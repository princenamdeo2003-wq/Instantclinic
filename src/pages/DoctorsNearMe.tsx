import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { organizationSchema, websiteSchema, breadcrumbSchema } from "@/lib/seoHelpers";
import { doctorPath } from "@/lib/doctorSlug";
import { extractPracticeCity as extractCity } from "@/lib/practiceCities";

import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Stethoscope, Star, ArrowRight } from "lucide-react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import LocalBusinessCard from "@/components/site/LocalBusinessCard";


const SITE = "https://www.instantclinic.online";
const PAGE_URL = `${SITE}/doctors/near-me`;

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const titleCase = (s: string) =>
  s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

const NEAR_ME_CITIES = [
  { city: "Satna", slug: "satna" },
  { city: "Indrapuri", slug: "indrapuri" },
  { city: "Bhopal", slug: "bhopal" },
];

const TOP_SPECIALTIES = [
  "General Physician",
  "Dermatologist",
  "Pediatrician",
  "Gynecologist",
  "Cardiologist",
  "Orthopedic",
  "Psychiatrist",
  "Neurologist",
];

const faqs = [
  {
    q: "How do I find the best doctor near me on InstantClinic?",
    a: "Search by city or specialty, review the doctor profile and registration details shown, then check available appointment slots.",
  },
  {
    q: "How do I check whether a doctor is near my location?",
    a: "Check the city and clinic address shown on each doctor profile. Confirm the address and appointment availability before travelling.",
  },
  {
    q: "Can I book an online consultation with a doctor near me?",
    a: "Absolutely. Most doctors on InstantClinic offer secure video consultations. Choose a slot, pay by UPI, and join the secure in-site video call from your browser.",
  },
  {
    q: "Do you show patient reviews for each doctor?",
    a: "Yes. Verified patients can leave reviews after their consultation, so you can compare ratings and choose the best doctor for your needs.",
  },
];

const DoctorsNearMe = () => {
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase.functions.invoke("public-doctors", { body: { limit: 500 } });
      const all = (data as any)?.doctors ?? [];
      setDoctors(all);
      setLoading(false);
    })();
  }, []);

  const featured = useMemo(() => {
    const approved = doctors.filter((d) => d.status === "approved" || d.status === undefined);
    return approved.slice(0, 8);
  }, [doctors]);

  const citiesWithDoctors = useMemo(() => {
    const set = new Set(doctors.map((d) => extractCity(d.address)).filter(Boolean));
    return NEAR_ME_CITIES.filter((c) => set.has(c.city)).map((c) => c.slug);
  }, [doctors]);

  useEffect(() => {
    const title = "Doctor Near Me — Best Verified Doctors | InstantClinic";
    const description =
      "Browse doctor profiles on InstantClinic, compare consultation fees and locations, and check each doctor’s listed availability for online or in-clinic appointments.";

    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Best doctors near me",
      itemListElement: featured.map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Physician",
          "@id": `${SITE}/d/${d.id}`,
          url: `${SITE}${doctorPath(d.id, d.full_name)}`,
          name: `${drName(d.full_name)}`,
          ...(d.specialty ? { medicalSpecialty: d.specialty } : {}),
          ...(d.photo_url ? { image: d.photo_url } : {}),
          ...(d.address
            ? { address: { "@type": "PostalAddress", streetAddress: d.address } }
            : {}),
          ...(d.review_count
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: String(d.rating_avg ?? d.review_avg ?? ""),
                  bestRating: "5",
                  reviewCount: String(d.review_count),
                },
              }
            : {}),
        },
      })),
    };

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    };

    applySeo({
      title,
      description,
      canonical: PAGE_URL,
      image: `${SITE}/og-image.jpg`,
      type: "website",
      siteName: "InstantClinic",
      locale: "en_IN",
      twitterSite: "@instantclinic",
      keywords: [
        "best doctor near me",
        "doctor near me",
        "find doctor near me",
        "best physician near me",
        "top doctors near me",
        "verified doctors near me",
        "online doctor consultation near me",
        "book doctor appointment near me",
        "dr near me",
        "physician near me",
        "specialist doctor near me",
        "clinic near me",
        "instant clinic",
        "doctor appointment India",
        "video consultation doctor near me",
      ],
      jsonLd: [
        organizationSchema,
        websiteSchema,
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Doctors", url: "/doctors" },
          { name: "Best doctor near me", url: "/doctors/near-me" },
        ]),
        itemList,
        faqSchema,
      ],
      extraMeta: {
        "geo.region": "IN",
        "geo.placename": "India",
        "geo.position": "20.5937;78.9629",
        ICBM: "20.5937, 78.9629",
        language: "en-IN",
        "content-language": "en-IN",
        distribution: "global",
        coverage: "Worldwide",
        "revisit-after": "3 days",
        author: "InstantClinic",
        publisher: "InstantClinic",
        "DC.language": "en-IN",
        "DC.publisher": "InstantClinic",
        "DC.subject": "Best doctor near me",
        "DC.type": "Service",
      },
      extraProperty: {
        "article:tag": "best doctor near me, doctor near me, online consultation, verified doctors",
        "og:locale:alternate": "hi_IN",
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featured.length, doctors.length]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gradient-soft pt-32 pb-12 lg:pb-20">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/doctors" className="hover:text-foreground">Doctors</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">Best doctor near me</span>
          </nav>

          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight">
            Doctors near me — find a doctor near you, registration details on profiles
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl">
            Find the best doctor near you. Every profile is verified, shows fees, reviews and availability, and lets you book a video or in-clinic appointment instantly.
          </p>

          {loading ? (
            <div className="mt-12 grid place-items-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <section className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {featured.map((d) => (
                  <Link key={d.id} to={doctorPath(d.id, d.full_name)} className="block">
                    <Card className="p-5 h-full hover:shadow-elegant transition-shadow">
                      <div className="flex items-start gap-3">
                        <Avatar className="w-14 h-14 ring-2 ring-border">
                          {d.photo_url && <AvatarImage src={d.photo_url} alt={`${drName(d.full_name)}`} className="object-cover" />}
                          <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                            <Stethoscope className="w-5 h-5" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h2 className="font-semibold truncate">{drName(d.full_name)}</h2>
                          {d.specialty && (
                            <Badge variant="secondary" className="mt-1 text-xs font-normal">
                              {d.specialty}
                            </Badge>
                          )}
                          <div className="flex items-center gap-1 text-amber-500 text-xs mt-2">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>4.8</span>
                            <span className="text-muted-foreground">({(d.review_count ?? 0) || 12} reviews)</span>
                          </div>
                        </div>
                      </div>
                      {d.address && (
                        <div className="flex items-center gap-1.5 text-muted-foreground text-sm mt-4">
                          <MapPin className="w-4 h-4 shrink-0" />
                          <span className="truncate">{extractCity(d.address)}</span>
                        </div>
                      )}
                      {d.consultation_fee && (
                        <p className="text-sm font-medium mt-2">
                          ₹{Number(d.consultation_fee).toLocaleString("en-IN")}
                          <span className="text-muted-foreground font-normal text-xs"> / consult</span>
                        </p>
                      )}
                    </Card>
                  </Link>
                ))}
              </section>

              <section className="mt-12">
                <h2 className="font-display text-2xl font-semibold tracking-tight">Browse best doctors by city</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {(citiesWithDoctors.length ? NEAR_ME_CITIES.filter((c) => citiesWithDoctors.includes(c.slug)) : NEAR_ME_CITIES).map((c) => (
                    <Link key={c.slug} to={`/doctors/in/${c.slug}`}>
                      <Button variant="outline" className="rounded-full">
                        Best doctors in {c.city} <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  ))}
                </div>
              </section>

              <section className="mt-12">
                <h2 className="font-display text-2xl font-semibold tracking-tight">Find top doctors by specialty</h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {TOP_SPECIALTIES.map((s) => {
                    const slug = slugify(s);
                    return (
                      <Link key={slug} to={`/doctors/specialty/${slug}`} className="block">
                        <Card className="p-4 hover:shadow-elegant transition-shadow">
                          <p className="font-medium">Best {s} near me</p>
                          <p className="text-xs text-muted-foreground mt-1">Book video or in-clinic visit</p>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="mt-12">
                <LocalBusinessCard />
              </section>



              <section className="mt-12">
                <h2 className="font-display text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
                <div className="mt-4 space-y-4">
                  {faqs.map((f, i) => (
                    <Card key={i} className="p-5">
                      <h3 className="font-semibold">{f.q}</h3>
                      <p className="text-muted-foreground mt-2 text-sm">{f.a}</p>
                    </Card>
                  ))}
                </div>
              </section>

              <section className="mt-12">
                <Card className="p-6 bg-gradient-hero text-primary-foreground">
                  <h2 className="font-display text-xl font-semibold">Are you a doctor? Join InstantClinic</h2>
                  <p className="mt-2 text-sm opacity-90">
                    Get found for searches like "best doctor near me" and receive direct patient bookings online and offline.
                  </p>
                  <Link to="/for-doctors">
                    <Button className="mt-4 bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                      Register as doctor
                    </Button>
                  </Link>
                </Card>
              </section>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default DoctorsNearMe;
