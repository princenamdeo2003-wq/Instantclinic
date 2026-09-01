import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, MapPin, Stethoscope, ArrowRight } from "lucide-react";
import { doctorPath } from "@/lib/doctorSlug";

type DoctorRow = {
  id: string;
  specialty: string | null;
  address: string | null;
  photo_url: string | null;
  full_name?: string | null;
};

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const extractCity = (address?: string | null) => {
  if (!address) return null;
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  return (parts.length >= 2 ? parts[parts.length - 2] : parts[0]).replace(/\s*\d{5,6}$/, "").trim();
};

/**
 * Homepage doctor search: type a doctor name, specialty or city and jump
 * straight to the matching profile / specialty / city page.
 */
const DoctorSearch = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.functions.invoke("public-doctors", { body: { limit: 100 } });
      setDoctors(((data as { doctors?: DoctorRow[] })?.doctors ?? []).filter(Boolean));
    })();
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const term = q.trim().toLowerCase();

  const matches = useMemo(() => {
    if (term.length < 2) return { doctors: [], specialties: [] as string[], cities: [] as string[] };
    const hit = (v?: string | null) => !!v && v.toLowerCase().includes(term);
    return {
      doctors: doctors.filter((d) => hit(d.full_name) || hit(d.specialty) || hit(d.address)).slice(0, 6),
      specialties: Array.from(
        new Set(doctors.map((d) => d.specialty).filter((s): s is string => hit(s))),
      ).slice(0, 3),
      cities: Array.from(
        new Set(doctors.map((d) => extractCity(d.address)).filter((c): c is string => hit(c))),
      ).slice(0, 3),
    };
  }, [doctors, term]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term) return navigate("/doctors");
    if (matches.doctors.length === 1) {
      return navigate(doctorPath(matches.doctors[0].id, matches.doctors[0].full_name));
    }
    navigate(`/doctors?q=${encodeURIComponent(q.trim())}`);
  };

  const hasResults =
    matches.doctors.length > 0 || matches.specialties.length > 0 || matches.cities.length > 0;

  return (
    <section aria-labelledby="doctor-search-heading" className="container -mt-8 lg:-mt-12 relative z-10">
      <div className="rounded-2xl border border-border/70 bg-card/95 backdrop-blur shadow-elevated p-5 sm:p-6">
        <h2 id="doctor-search-heading" className="font-display text-xl sm:text-2xl font-semibold">
          Search verified doctors
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Find a doctor by name, specialty or city and book in seconds.
        </p>

        <div ref={boxRef} className="relative mt-4">
          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-3" role="search">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                className="pl-9 h-12"
                placeholder="e.g. Dr. Sahil Kumar, dermatologist, Bhopal"
                aria-label="Search doctors by name, specialty or city"
              />
            </div>
            <Button type="submit" size="lg" className="h-12" aria-label="Search doctors">
              Search <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {open && term.length >= 2 && (
            <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-border bg-popover shadow-elevated overflow-hidden z-50">
              {!hasResults && (
                <p className="px-4 py-4 text-sm text-muted-foreground">
                  No match yet — <Link to="/doctors" className="underline">browse all doctors</Link>.
                </p>
              )}

              {matches.doctors.map((d) => (
                <Link
                  key={d.id}
                  to={doctorPath(d.id, d.full_name)}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-accent transition-colors"
                >
                  <Avatar className="w-9 h-9">
                    <AvatarImage src={d.photo_url ?? undefined} alt={`Dr. ${d.full_name ?? "doctor"}`} />
                    <AvatarFallback>{(d.full_name ?? "D").charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">Dr. {d.full_name ?? "Doctor"}</span>
                    <span className="block text-xs text-muted-foreground truncate">
                      {[d.specialty, extractCity(d.address)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              ))}

              {matches.specialties.map((s) => (
                <Link
                  key={`s-${s}`}
                  to={`/doctors/specialty/${slugify(s)}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent transition-colors"
                >
                  <Stethoscope className="w-4 h-4 text-primary shrink-0" /> {s} doctors
                </Link>
              ))}

              {matches.cities.map((c) => (
                <Link
                  key={`c-${c}`}
                  to={`/doctors/in/${slugify(c)}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent transition-colors"
                >
                  <MapPin className="w-4 h-4 text-primary shrink-0" /> Doctors in {c}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default DoctorSearch;
