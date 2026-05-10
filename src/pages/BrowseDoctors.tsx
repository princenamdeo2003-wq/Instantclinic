import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Stethoscope, IndianRupee, ArrowRight } from "lucide-react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";

const titleCase = (s: string) =>
  s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const extractCity = (address?: string | null) => {
  if (!address) return null;
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  return parts[parts.length - 2] || parts[parts.length - 1];
};

type Mode = "all" | "specialty" | "city";

const BrowseDoctors = ({ mode }: { mode: Mode }) => {
  const params = useParams();
  const slug = mode === "specialty" ? params.specialty : mode === "city" ? params.city : null;
  const label = slug ? titleCase(slug) : null;

  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase.functions.invoke("public-doctors", { body: { limit: 100 } });
      const all = (data as any)?.doctors ?? [];
      setDoctors(all);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    if (mode === "all" || !label) return doctors;
    if (mode === "specialty") {
      return doctors.filter((d) => slugify(d.specialty || "") === slug);
    }
    return doctors.filter((d) => slugify(extractCity(d.address) || "") === slug);
  }, [doctors, mode, label, slug]);

  const allSpecialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty).filter(Boolean))) as string[],
    [doctors],
  );
  const allCities = useMemo(
    () => Array.from(new Set(doctors.map((d) => extractCity(d.address)).filter(Boolean))) as string[],
    [doctors],
  );

  useEffect(() => {
    const origin = window.location.origin;
    let title = "Find verified doctors near you | Instant Clinic";
    let description =
      "Browse verified doctors on Instant Clinic. Book online video consultations or in-clinic visits across India — 24/7 appointments, secure payments, instant confirmations.";
    let canonical = `${origin}/doctors`;
    let h1 = "Find verified doctors on Instant Clinic";

    if (mode === "specialty" && label) {
      title = `${label} doctors — book online consultation | Instant Clinic`;
      description = `Consult verified ${label} specialists on Instant Clinic. Book a video consultation or in-clinic visit, view fees, qualifications and availability.`;
      canonical = `${origin}/doctors/specialty/${slug}`;
      h1 = `${label} doctors`;
    } else if (mode === "city" && label) {
      title = `Doctors in ${label} — book online consultation | Instant Clinic`;
      description = `Find verified doctors practicing in ${label}. Book online video consultations or in-clinic visits on Instant Clinic — view fees, specialties and availability.`;
      canonical = `${origin}/doctors/in/${slug}`;
      h1 = `Doctors in ${label}`;
    }

    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: filtered.slice(0, 50).map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${origin}/d/${d.id}`,
        name: `Dr. ${d.full_name}${d.specialty ? ` — ${d.specialty}` : ""}`,
      })),
    };
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
        { "@type": "ListItem", position: 2, name: "Doctors", item: `${origin}/doctors` },
        ...(label
          ? [{ "@type": "ListItem", position: 3, name: label, item: canonical }]
          : []),
      ],
    };

    applySeo({
      title,
      description,
      canonical,
      type: "website",
      keywords: [
        "online doctor consultation",
        "book doctor appointment",
        label && `${label} doctor`,
        label && mode === "specialty" && `best ${label}`,
        label && mode === "city" && `doctors in ${label}`,
        "Instant Clinic",
      ].filter(Boolean) as string[],
      jsonLd: [itemList, breadcrumb],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, label, slug, filtered.length]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gradient-soft py-12 lg:py-20">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/doctors" className="hover:text-foreground">Doctors</Link>
            {label && (
              <>
                <span className="mx-2">/</span>
                <span className="text-foreground">{label}</span>
              </>
            )}
          </nav>

          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight">
            {mode === "all" && "Verified doctors on Instant Clinic"}
            {mode === "specialty" && label && `${label} doctors — online & in-clinic`}
            {mode === "city" && label && `Doctors in ${label}`}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl">
            {mode === "specialty" && label
              ? `Book a video consultation or in-clinic visit with verified ${label} specialists across India. Instant confirmations, transparent fees, secure UPI payments.`
              : mode === "city" && label
              ? `Consult verified doctors practicing in ${label}. Online video consultations and in-clinic appointments — book in seconds on Instant Clinic.`
              : `Browse verified doctors across specialties and cities. Book a consultation 24/7 on Instant Clinic.`}
          </p>

          {loading ? (
            <div className="mt-12 grid place-items-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <>
              <section className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((d) => (
                  <Link key={d.id} to={`/d/${d.id}`} className="block">
                    <Card className="p-5 h-full hover:shadow-elegant transition-shadow">
                      <div className="flex gap-3">
                        <Avatar className="w-14 h-14 ring-2 ring-border">
                          {d.photo_url && <AvatarImage src={d.photo_url} alt={`Dr. ${d.full_name}`} className="object-cover" />}
                          <AvatarFallback className="bg-gradient-hero text-primary-foreground"><Stethoscope className="w-5 h-5" /></AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold truncate">Dr. {d.full_name}</h2>
                          {d.specialty && <p className="text-sm text-primary truncate">{d.specialty}</p>}
                          {d.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" /> {d.address}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <Badge variant="secondary">✓ Verified</Badge>
                        {d.consultation_fee ? (
                          <span className="text-sm font-semibold flex items-center">
                            <IndianRupee className="w-3.5 h-3.5" />{Number(d.consultation_fee).toLocaleString("en-IN")}
                          </span>
                        ) : null}
                      </div>
                    </Card>
                  </Link>
                ))}
                {filtered.length === 0 && (
                  <Card className="p-8 text-center sm:col-span-2 lg:col-span-3">
                    <p className="text-muted-foreground">No verified doctors yet for this filter. Check back soon — new doctors join Instant Clinic every week.</p>
                    <Link to="/doctors" className="inline-block mt-4"><Button variant="hero">Browse all doctors <ArrowRight className="w-4 h-4" /></Button></Link>
                  </Card>
                )}
              </section>

              {mode !== "specialty" && allSpecialties.length > 0 && (
                <section className="mt-14">
                  <h2 className="font-display text-2xl font-semibold mb-4">Browse by specialty</h2>
                  <ul className="flex flex-wrap gap-2">
                    {allSpecialties.map((s) => (
                      <li key={s}>
                        <Link to={`/doctors/specialty/${slugify(s)}`}>
                          <Badge variant="secondary" className="text-sm py-1.5 px-3 hover:bg-primary hover:text-primary-foreground transition-colors">
                            {s} doctors
                          </Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {mode !== "city" && allCities.length > 0 && (
                <section className="mt-10">
                  <h2 className="font-display text-2xl font-semibold mb-4">Browse by city</h2>
                  <ul className="flex flex-wrap gap-2">
                    {allCities.map((c) => (
                      <li key={c}>
                        <Link to={`/doctors/in/${slugify(c)}`}>
                          <Badge variant="secondary" className="text-sm py-1.5 px-3 hover:bg-primary hover:text-primary-foreground transition-colors">
                            Doctors in {c}
                          </Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default BrowseDoctors;
