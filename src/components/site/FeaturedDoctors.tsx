import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MapPin, Stethoscope, ArrowRight, Search, X, BadgeCheck, Info } from "lucide-react";
import { doctorPath } from "@/lib/doctorSlug";
import { hasValidRegistrationNo, isVerifiedDoctor } from "@/lib/doctorVerification";

type DoctorRow = {
  id: string;
  specialty: string | null;
  address: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  qualifications: string;
  full_name?: string | null;
};

// Common Indian state/city abbreviations & aliases → canonical lowercase forms.
// Both directions are added so a search for "mum" matches "Mumbai" and vice versa.
const LOCATION_ALIASES: Record<string, string[]> = {
  // States / UTs
  mh: ["maharashtra"], maha: ["maharashtra"],
  ka: ["karnataka"], kar: ["karnataka"],
  tn: ["tamil nadu", "tamilnadu"], tamilnadu: ["tamil nadu"],
  ap: ["andhra pradesh"], ts: ["telangana"], tg: ["telangana"],
  kl: ["kerala"], ker: ["kerala"],
  dl: ["delhi"], ncr: ["delhi", "noida", "gurgaon", "gurugram", "ghaziabad", "faridabad"],
  up: ["uttar pradesh"], mp: ["madhya pradesh"],
  rj: ["rajasthan"], gj: ["gujarat"], pb: ["punjab"], hr: ["haryana"],
  wb: ["west bengal"], br: ["bihar"], jh: ["jharkhand"], or: ["odisha", "orissa"],
  ch: ["chandigarh"], ga: ["goa"], as: ["assam"], jk: ["jammu and kashmir", "kashmir"],
  // Cities
  blr: ["bangalore", "bengaluru"], bangalore: ["bengaluru"], bengaluru: ["bangalore"],
  bom: ["mumbai", "bombay"], mumbai: ["bombay"], bombay: ["mumbai"],
  del: ["delhi", "new delhi"], "new delhi": ["delhi"],
  hyd: ["hyderabad"], chn: ["chennai", "madras"], madras: ["chennai"],
  pune: ["puna"], kol: ["kolkata", "calcutta"], calcutta: ["kolkata"],
  ahd: ["ahmedabad"], jpr: ["jaipur"], lko: ["lucknow"],
  ggn: ["gurgaon", "gurugram"], gurgaon: ["gurugram"], gurugram: ["gurgaon"],
  noida: ["greater noida"], "gr noida": ["greater noida"],
  trv: ["trivandrum", "thiruvananthapuram"], thiruvananthapuram: ["trivandrum"],
  cbe: ["coimbatore"], vizag: ["visakhapatnam"], visakhapatnam: ["vizag"],
};

const STOPWORDS = new Set(["near", "in", "at", "the", "and", "of", "road", "rd", "street", "st"]);

function tokenizeLocation(input: string): string[] {
  const cleaned = input.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const raw = cleaned.split(" ").filter((t) => t.length > 1 && !STOPWORDS.has(t));
  const expanded = new Set<string>();
  for (const t of raw) {
    expanded.add(t);
    const aliases = LOCATION_ALIASES[t];
    if (aliases) aliases.forEach((a) => expanded.add(a));
  }
  return Array.from(expanded);
}

// Levenshtein distance (iterative, two-row). Small strings only — bail out if size differs too much.
function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= n; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > max) return max + 1; // early exit
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

// Allowed typos scale with token length: 0 for ≤3 chars, 1 for 4–6, 2 for 7+.
function fuzzyTolerance(len: number): number {
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  return 2;
}

function tokenMatches(query: string, candidates: string[]): boolean {
  if (candidates.includes(query)) return true;
  for (const c of candidates) {
    if (c.includes(query) || query.includes(c)) return true;
  }
  const tol = fuzzyTolerance(query.length);
  if (tol === 0) return false;
  for (const c of candidates) {
    if (Math.abs(c.length - query.length) > tol) continue;
    if (editDistance(query, c, tol) <= tol) return true;
  }
  return false;
}

const FeaturedDoctors = () => {
  const [doctors, setDoctors] = useState<(DoctorRow & { full_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [specialty, setSpecialty] = useState<string>("all");
  const [location, setLocation] = useState<string>("");
  const [nextSlots, setNextSlots] = useState<Record<string, { time: string }[]>>({});

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", {
        body: { limit: 60 },
      });

      if (error) {
        setDoctors([]);
        setLoading(false);
        return;
      }

      const list = ((data as { doctors?: (DoctorRow & { full_name?: string | null })[] })?.doctors ?? []);
      setDoctors(list);
      setLoading(false);

      if (list.length > 0) {
        const { data: ns } = await supabase.functions.invoke("next-slots", {
          body: {
            doctorIds: list.map((d) => d.id),
            tzOffsetMinutes: new Date().getTimezoneOffset(),
            perDoctor: 2,
            lookaheadDays: 14,
          },
        });
        setNextSlots(((ns as any)?.slots) ?? {});
      }
    })();
  }, []);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => { if (d.specialty) set.add(d.specialty.trim()); });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [doctors]);

  const queryTokens = useMemo(() => tokenizeLocation(location), [location]);

  const filtered = useMemo(() => {
    return doctors.filter((d) => {
      const matchesSpec = specialty === "all" || (d.specialty?.trim() === specialty);
      if (!matchesSpec) return false;
      if (queryTokens.length === 0) return true;
      const haystack = tokenizeLocation(d.address ?? "");
      // every token in the query must match (exact, substring, or fuzzy) some address token
      return queryTokens.every((t) => tokenMatches(t, haystack));
    });
  }, [doctors, specialty, queryTokens]);

  const visible = filtered.slice(0, 6);
  const hasFilters = specialty !== "all" || location.trim().length > 0;

  if (!loading && doctors.length === 0) return null;

  return (
    <section id="doctors" className="py-20 md:py-28 bg-secondary/30">
      <div className="container">
        <div className="max-w-2xl mb-8">
          <div className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Our network</div>
          <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight">
            Meet our doctors
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Doctors ready to consult with you online or at their clinic. Profiles with verified registration carry a badge.
          </p>
        </div>

        {/* Search & filter */}
        <div className="mb-8 grid gap-3 md:grid-cols-[1fr_240px_auto] bg-background rounded-xl border p-3 shadow-soft">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Search by location, city or area"
              className="pl-9"
              aria-label="Search doctors by location"
            />
          </div>
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger aria-label="Filter by specialty">
              <SelectValue placeholder="All specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All specialties</SelectItem>
              {specialties.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            onClick={() => { setSpecialty("all"); setLocation(""); }}
            disabled={!hasFilters}
          >
            <X className="w-4 h-4" /> Clear
          </Button>
        </div>

        {!loading && filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No doctors match your filters. Try a different specialty or location.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(loading ? Array.from({ length: 3 }) : visible).map((d: any, i) => (
              <Card key={d?.id ?? i} className="p-6 hover:shadow-lg transition-shadow">
                {loading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="w-16 h-16 rounded-full bg-muted" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-4">
                      <Avatar className="w-16 h-16 border-2 border-background shadow">
                        <AvatarImage
                          src={d.photo_url ?? undefined}
                          alt={
                            d.full_name
                              ? `Profile photo of ${d.full_name}${d.specialty ? `, ${d.specialty} on InstantClinic` : " on InstantClinic"}`
                              : "Healthcare professional on InstantClinic"
                          }
                        />
                        <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                          <Stethoscope className="w-6 h-6" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold truncate">{drName(d.full_name ?? "Doctor")}</span>
                          {isVerifiedDoctor(d) && (
                            <BadgeCheck className="w-4 h-4 shrink-0 text-primary" aria-label="Verified doctor" />
                          )}
                        </div>
                        {d.specialty && (
                          <div className="text-sm text-primary font-medium truncate">{d.specialty}</div>
                        )}
                        <div className="text-xs text-muted-foreground truncate">{d.qualifications}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          {isVerifiedDoctor(d) && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium cursor-help"
                                >
                                  <BadgeCheck className="w-3 h-3" /> Verified
                                  <Info className="w-2.5 h-2.5 opacity-70" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[220px] text-xs">
                                This doctor's medical council registration number has been checked against
                                official records by our team.
                              </TooltipContent>
                            </Tooltip>
                          )}
                          {d.experience_years ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground font-medium">
                              {d.experience_years}+ yrs experience
                            </span>
                          ) : null}
                        </div>
                        {isVerifiedDoctor(d) && (
                          <div className="text-[11px] text-muted-foreground mt-1 leading-snug">
                            Registration verified with the medical council
                          </div>
                        )}
                        {hasValidRegistrationNo(d.registration_no) && (
                          <div className="text-[11px] text-muted-foreground mt-1 truncate">
                            Reg. No: {d.registration_no}
                          </div>
                        )}
                      </div>
                    </div>
                    {d.address && (
                      <div className="mt-4 text-sm text-muted-foreground flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                        <span className="line-clamp-2">{d.address}</span>
                      </div>
                    )}
                    <div className="mt-4">
                      <div className="text-xs font-medium text-muted-foreground mb-2">Next available</div>
                      {nextSlots[d.id] === undefined ? (
                        <div className="flex gap-1.5">
                          {[0, 1].map((k) => <div key={k} className="h-7 w-24 rounded-md bg-muted animate-pulse" />)}
                        </div>
                      ) : nextSlots[d.id].length === 0 ? (
                        <div className="text-xs text-muted-foreground italic">No openings in the next 14 days</div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {nextSlots[d.id].map((s) => {
                            const dt = new Date(s.time);
                            const label = `${dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · ${dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`;
                            return (
                              <Link
                                key={s.time}
                                to={`/patient/doctors?doctor=${d.id}&slot=${encodeURIComponent(s.time)}`}
                                title="Review and book this slot"
                                className="text-xs px-2.5 py-1 rounded-md border border-border bg-secondary/40 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                              >
                                {label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <div className="text-sm">
                        {d.consultation_fee && d.consultation_fee > 0 ? (
                          <><span className="text-muted-foreground">Fee </span><span className="font-semibold">₹{Number(d.consultation_fee).toLocaleString("en-IN")}</span></>
                        ) : (
                          <span className="text-muted-foreground">Consultation</span>
                        )}
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link to={doctorPath(d.id, d.full_name)}>View <ArrowRight className="w-4 h-4" /></Link>
                      </Button>
                    </div>
                  </>
                )}
              </Card>
            ))}
          </div>
        )}

        {!loading && doctors.length > 0 && (
          <div className="mt-10 text-center">
            <Button asChild size="lg" className="gap-2">
              <Link to="/doctors" aria-label="View all registered doctors">
                View all {doctors.length} registered doctors <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground mt-3">
              Browse doctors on InstantClinic by specialty and city.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedDoctors;
