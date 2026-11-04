import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { organizationSchema, websiteSchema, breadcrumbSchema, medicalClinicSchema } from "@/lib/seoHelpers";
import { doctorPath } from "@/lib/doctorSlug";

import Header from "@/components/site/Header";
import LocalCities, { localSeoKeywords } from "@/components/site/LocalCities";
import LocalBusinessCard, { CLINIC_NAP } from "@/components/site/LocalBusinessCard";
import Footer from "@/components/site/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { MapPin, BadgeCheck, Stethoscope, ArrowRight, Search } from "lucide-react";

const SITE = "https://www.instantclinic.online";
const PAGE_URL = `${SITE}/doctor-directory`;

type DirectoryDoctor = {
  id: string;
  full_name: string | null;
  specialty: string | null;
  address: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  qualifications: string | null;
  experience_years: number | null;
  mci_verified: boolean | null;
};

const DoctorDirectory = () => {
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.functions.invoke("public-doctors", { body: { limit: 500 } });
      setDoctors((data as any)?.doctors ?? []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d) =>
      [d.full_name, d.specialty, d.address, d.qualifications]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q)),
    );
  }, [doctors, query]);

  useEffect(() => {
    applySeo({
      title: "Doctor Directory — All Verified Doctors | Instant Clinic",
      description:
        "Consult a doctor near you or an online doctor in your city. Browse verified doctors across India with photos, specialties and fees, and book online or in-clinic.",
      canonical: PAGE_URL,
      image: `${SITE}/og-image.jpg`,
      imageWidth: 1200,
      imageHeight: 630,
      type: "website",
      keywords: [...localSeoKeywords,
        "doctor directory",
        "doctor directory India",
        "list of verified doctors",
        "find a doctor online",
        "book doctor appointment online",
        "online doctor consultation",
        "verified doctors India",
        "Instant Clinic doctors",
      ],
      jsonLd: [
        organizationSchema,
        websiteSchema,
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Doctor Directory", url: "/doctor-directory" },
        ]),
        medicalClinicSchema({
          name: "Instant Clinic",
          url: PAGE_URL,
          image: `${SITE}/logo.jpeg`,
          telephone: CLINIC_NAP.phone,
          email: CLINIC_NAP.email,
          address: CLINIC_NAP.street,
          city: CLINIC_NAP.city,
          region: CLINIC_NAP.region,
          postalCode: CLINIC_NAP.postalCode,
          hasMap: CLINIC_NAP.mapUrl,
          alwaysOpen: true,
          priceRange: "₹₹",
        }),
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Doctor Directory — Instant Clinic",
          url: PAGE_URL,
          description:
            "Complete directory of verified doctors on Instant Clinic with photos, specialties, fees and direct booking links.",
          isPartOf: { "@type": "WebSite", name: "Instant Clinic", url: SITE },
        },
      ],
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-6xl px-4 py-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link to="/" className="hover:underline">Home</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">Doctor Directory</li>
          </ol>
        </nav>

        <header className="mt-4 mb-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Doctor Directory
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Every verified doctor on Instant Clinic — with photo, specialty,
            consultation fee and a direct booking link. All doctors are
            manually verified before their profile goes live.
          </p>
          <div className="relative mt-5 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, specialty or city…"
              className="pl-9"
              aria-label="Search doctors"
            />
          </div>
        </header>

        {loading ? (
          <p className="py-16 text-center text-muted-foreground">Loading doctors…</p>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">
            No doctors match your search.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((d) => {
              const name = d.full_name || "Doctor";
              const path = doctorPath(d.id, d.full_name);
              return (
                <li key={d.id}>
                  <Card className="flex h-full flex-col p-5">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-16 w-16">
                        <AvatarImage src={d.photo_url ?? undefined} alt={name} />
                        <AvatarFallback>
                          {name.replace(/^dr\.?\s+/i, "").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold leading-tight">
                          <Link to={path} className="hover:underline">
                            {name}
                          </Link>
                        </h2>
                        {d.specialty && (
                          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                            <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                            {d.specialty}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {d.mci_verified && (
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <BadgeCheck className="h-3 w-3" /> Verified
                            </Badge>
                          )}
                          {typeof d.experience_years === "number" && d.experience_years > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {d.experience_years}+ yrs exp
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {d.qualifications && (
                      <p className="mt-3 line-clamp-1 text-sm text-muted-foreground">
                        {d.qualifications}
                      </p>
                    )}
                    {d.address && (
                      <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="line-clamp-1">{d.address}</span>
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                      <div>
                        {d.consultation_fee != null ? (
                          <>
                            <span className="text-lg font-semibold">₹{d.consultation_fee}</span>
                            <span className="ml-1 text-xs text-muted-foreground">/ consult</span>
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">Fee on profile</span>
                        )}
                      </div>
                      <Button asChild size="sm">
                        <Link to={path}>
                          Book <ArrowRight className="ml-1 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        <LocalCities id="directory-cities" />

        <div className="mt-10">
          <LocalBusinessCard heading="Instant Clinic — address, contact & hours" />
        </div>

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Are you a doctor?{" "}
          <Link to="/for-doctors" className="font-medium text-primary hover:underline">
            Join Instant Clinic
          </Link>{" "}
          and get listed in this directory.
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default DoctorDirectory;
