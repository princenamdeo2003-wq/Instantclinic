import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, MapPin, Search, X, ArrowRight, Stethoscope } from "lucide-react";

type HospitalRow = {
  id: string;
  name: string;
  kind: string;
  city: string | null;
  address: string | null;
  description: string | null;
  logo_url: string | null;
};

type Hospital = HospitalRow & { specialties: string[] };

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const FeaturedHospitals = () => {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [kind, setKind] = useState("all");

  useEffect(() => {
    (async () => {
      const { data: hs } = await supabase
        .from("hospitals")
        .select("id, name, kind, city, address, description, logo_url")
        .eq("status", "approved")
        .neq("kind", "lab")
        .order("created_at", { ascending: false })
        .limit(60);

      const list = (hs ?? []) as HospitalRow[];
      if (list.length === 0) {
        setHospitals([]);
        setLoading(false);
        return;
      }

      const [{ data: links }, { data: docData }] = await Promise.all([
        supabase
          .from("hospital_doctors")
          .select("hospital_id, doctor_id")
          .in("hospital_id", list.map((h) => h.id)),
        supabase.functions.invoke("public-doctors", { body: { limit: 100 } }),
      ]);

      const specialtyByDoctor = new Map<string, string>();
      ((docData as { doctors?: { id: string; specialty: string | null }[] })?.doctors ?? []).forEach((d) => {
        if (d.specialty) specialtyByDoctor.set(d.id, d.specialty.trim());
      });

      const specsByHospital = new Map<string, Set<string>>();
      (links ?? []).forEach((l) => {
        const spec = specialtyByDoctor.get(l.doctor_id);
        if (!spec) return;
        if (!specsByHospital.has(l.hospital_id)) specsByHospital.set(l.hospital_id, new Set());
        specsByHospital.get(l.hospital_id)!.add(spec);
      });

      setHospitals(
        list.map((h) => ({
          ...h,
          specialties: Array.from(specsByHospital.get(h.id) ?? []).sort((a, b) => a.localeCompare(b)),
        }))
      );
      setLoading(false);
    })();
  }, []);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    hospitals.forEach((h) => h.specialties.forEach((s) => set.add(s)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [hospitals]);

  const filtered = useMemo(() => {
    const tokens = normalize(query).split(" ").filter(Boolean);
    return hospitals.filter((h) => {
      if (kind !== "all" && h.kind !== kind) return false;
      if (specialty !== "all" && !h.specialties.includes(specialty)) return false;
      if (tokens.length === 0) return true;
      const haystack = normalize(`${h.name} ${h.city ?? ""} ${h.address ?? ""}`);
      return tokens.every((t) => haystack.includes(t));
    });
  }, [hospitals, query, specialty, kind]);

  const visible = filtered.slice(0, 6);
  const hasFilters = query.trim().length > 0 || specialty !== "all" || kind !== "all";

  if (!loading && hospitals.length === 0) return null;

  return (
    <section id="hospitals" className="py-20 md:py-28 bg-background">
      <div className="container">
        <div className="max-w-2xl mb-8">
          <div className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Facilities</div>
          <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight">
            Find hospitals &amp; clinics near you
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Search verified hospitals and clinics by location or specialty and book with their doctors.
          </p>
        </div>

        <div className="mb-8 grid gap-3 md:grid-cols-[1fr_200px_180px_auto] bg-card rounded-xl border p-3 shadow-soft">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, city or area"
              className="pl-9"
              aria-label="Search hospitals and clinics by location"
            />
          </div>
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger aria-label="Filter hospitals by specialty">
              <SelectValue placeholder="All specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All specialties</SelectItem>
              {specialties.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger aria-label="Filter by facility type">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="hospital">Hospitals</SelectItem>
              <SelectItem value="clinic">Clinics</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            onClick={() => { setQuery(""); setSpecialty("all"); setKind("all"); }}
            disabled={!hasFilters}
          >
            <X className="w-4 h-4" /> Clear
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Card key={i} className="p-6 h-40 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            No hospitals or clinics match your search. Try a different location or specialty.
          </Card>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((h) => (
                <Card key={h.id} className="p-6 flex flex-col gap-4 hover:shadow-elegant transition-smooth">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-secondary grid place-items-center overflow-hidden shrink-0">
                      {h.logo_url ? (
                        <img src={h.logo_url} alt={`${h.name} logo`} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <Building2 className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium truncate">{h.name}</h3>
                      <div className="text-sm text-muted-foreground capitalize">{h.kind}</div>
                    </div>
                  </div>

                  {(h.city || h.address) && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{h.city || h.address}</span>
                    </div>
                  )}

                  {h.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {h.specialties.slice(0, 3).map((s) => (
                        <Badge key={s} variant="secondary" className="gap-1">
                          <Stethoscope className="w-3 h-3" /> {s}
                        </Badge>
                      ))}
                      {h.specialties.length > 3 && (
                        <Badge variant="outline">+{h.specialties.length - 3}</Badge>
                      )}
                    </div>
                  )}

                  <Button asChild variant="outline" className="mt-auto">
                    <Link to={`/h/${h.id}`}>
                      View facility <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </Card>
              ))}
            </div>
            {filtered.length > visible.length && (
              <p className="text-sm text-muted-foreground mt-6">
                Showing {visible.length} of {filtered.length} matching facilities — refine your search to narrow results.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default FeaturedHospitals;
