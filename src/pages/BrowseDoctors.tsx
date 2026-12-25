import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, Navigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { analytics } from "@/lib/analytics";
import { getSpecialtyMeta } from "@/lib/specialtySeo";

import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, MapPin, Stethoscope, IndianRupee, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import LocalBusinessCard from "@/components/site/LocalBusinessCard";
import { doctorPath } from "@/lib/doctorSlug";
import { extractPracticeCity as extractCity } from "@/lib/practiceCities";
import { PAGE_META, landingFor, founderFirst, faqSchema } from "@/lib/seoLanding";
import { isVerifiedDoctor } from "@/lib/doctorVerification";


const PAGE_SIZE = 12;

const setPrevNextLinks = (prev: string | null, next: string | null) => {
  document.head.querySelectorAll('link[data-seo-pagination="1"]').forEach((el) => el.remove());
  const add = (rel: "prev" | "next", href: string) => {
    const l = document.createElement("link");
    l.setAttribute("rel", rel);
    l.setAttribute("href", href);
    l.dataset.seoPagination = "1";
    document.head.appendChild(l);
  };
  if (prev) add("prev", prev);
  if (next) add("next", next);
};

const SITE = "https://www.instantclinic.online";

const titleCase = (s: string) =>
  s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type Mode = "all" | "specialty" | "city";

/** Free-text search across doctor name, specialty and address. */
const searchFilter = (list: any[], q: string) => {
  const term = q.trim().toLowerCase();
  if (!term) return list;
  return list.filter((d) =>
    [d.full_name, d.specialty, d.address, d.qualifications]
      .filter(Boolean)
      .some((v: string) => v.toLowerCase().includes(term)),
  );
};

const setRobots = (content: string) => {
  let el = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("name", "robots");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const BrowseDoctors = ({ mode }: { mode: Mode }) => {
  const params = useParams();
  const slug = mode === "specialty" ? params.specialty : mode === "city" ? params.city : null;
  const label = slug ? titleCase(slug) : null;

  const pageParam = params.page;
  const parsedPage = pageParam ? Number(pageParam) : 1;
  const pageIsValid = !pageParam || (/^\d+$/.test(pageParam) && parsedPage >= 1);
  const page = pageIsValid && parsedPage >= 1 ? parsedPage : 1;

  // Hand-written landing copy (Bhopal, endocrinology); shown on page 1 only.
  const landingPage = landingFor(mode, slug);
  const landing = page === 1 ? landingPage : null;

  const basePath =
    mode === "specialty" ? `/doctors/specialty/${slug}`
    : mode === "city" ? `/doctors/in/${slug}`
    : `/doctors`;
  const baseCanonical = `${SITE}${basePath}`;
  const pageUrl = (n: number) => (n <= 1 ? baseCanonical : `${baseCanonical}/page/${n}`);

  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";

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

  // Analytics: a visitor reached a Find-a-doctor results page.
  useEffect(() => {
    analytics.findDoctorsViewed({
      mode,
      specialty: mode === "specialty" ? label || undefined : undefined,
      city: mode === "city" ? label || undefined : undefined,
      results_count: filtered.length,
      query: query || undefined,
      page,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, label, query, page, loading]);

  const filtered = useMemo(() => {
    let list = doctors;
    if (mode === "specialty" && label) {
      list = doctors.filter((d) => slugify(d.specialty || "") === slug);
    } else if (mode === "city" && label) {
      list = doctors.filter((d) => slugify(extractCity(d.address) || "") === slug);
    }
    return searchFilter(landingPage ? founderFirst(list) : list, query);
  }, [doctors, mode, label, slug, query, landingPage]);


  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageOutOfRange = !loading && (page > totalPages || !pageIsValid);
  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );

  const allSpecialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty).filter(Boolean))) as string[],
    [doctors],
  );
  const allCities = useMemo(
    () => Array.from(new Set(doctors.map((d) => extractCity(d.address)).filter(Boolean))) as string[],
    [doctors],
  );

  // For specialty pages: which cities have this specialty (and vice versa) → cross-link combos
  const crossLinkCities = useMemo(() => {
    if (mode !== "specialty") return [];
    return Array.from(
      new Set(filtered.map((d) => extractCity(d.address)).filter(Boolean)),
    ) as string[];
  }, [filtered, mode]);

  const crossLinkSpecialties = useMemo(() => {
    if (mode !== "city") return [];
    return Array.from(
      new Set(filtered.map((d) => d.specialty).filter(Boolean)),
    ) as string[];
  }, [filtered, mode]);

  const faqs = useMemo(() => {
    if (landingPage) return landingPage.faqs;
    const subject =
      mode === "specialty" && label
        ? `a ${label} specialist`
        : mode === "city" && label
        ? `a doctor in ${label}`
        : "a doctor";
    return [
      {
        q: `How do I book ${subject} on InstantClinic?`,
        a: "Pick a doctor, choose an available time slot, and pay securely by UPI. You'll get an instant confirmation and a video-call link (for online consults) or clinic address (for in-person visits).",
      },
      {
        q: "Are the doctors on InstantClinic verified?",
        a: "Doctors submit their medical-council registration number and qualifications when they join. Profiles whose registration we have verified carry a Verified badge; where verification is still pending, the profile says so instead of showing the badge.",
      },
      {
        q: "Can I consult online or do I need to visit a clinic?",
        a: "Both. Doctors offer secure video consultations and, where listed, in-clinic visits. You choose what suits you at booking time.",
      },
      {
        q: "Will I get a digital prescription?",
        a: "Yes. After the consultation, the doctor issues a digital prescription you can download from your patient dashboard and share with any pharmacy.",
      },
    ];
  }, [mode, label, landingPage]);

  useEffect(() => {
    let title: string = PAGE_META.doctors.title;
    let description: string = PAGE_META.doctors.description;
    let keywords: string[] = [
      "doctor near me",
      "doctors near me",
      "best doctor near me",
      "general physician near me",
      "online doctor consultation",
      "book doctor appointment",
      "video consultation India",
      "verified doctors online",
      "instant clinic",
    ];

    const specMeta = mode === "specialty" && slug ? getSpecialtyMeta(slug, label || "") : null;

    if (specMeta) {
      title = `${specMeta.label} Doctors Online — Book Consultation | InstantClinic`;
      description = specMeta.tagline;
      keywords = [
        `${specMeta.label} doctor`,
        `${specMeta.label} doctor near me`,
        `best ${specMeta.label} online`,
        `online ${specMeta.label} consultation`,
        `${specMeta.label} appointment booking`,
        `top ${specMeta.label} in India`,
        ...specMeta.synonyms.map((s) => `${s} online`),
        ...specMeta.conditions.map((c) => `${c} doctor`),
        ...specMeta.conditions.map((c) => `${c} treatment online`),
        ...specMeta.procedures,
        "video consultation India",
        "digital prescription",
        "verified doctors",
        "instant clinic",
      ];
    } else if (mode === "city" && label) {
      title = `Doctors in ${label} — Online & In-Clinic Appointments | InstantClinic`;
      description = `Browse doctor profiles with practice addresses in ${label}. Compare listed consultation fees and check each doctor’s available online or in-clinic appointment slots.`;
      keywords = [
        `best doctor in ${label}`,
        `doctors in ${label}`,
        `doctor near me ${label}`,
        `best doctors ${label}`,
        `online doctor ${label}`,
        `book doctor ${label}`,
        `general physician in ${label}`,
        `${label} clinic online`,
        "video consultation India",
        "verified doctors",
        "instant clinic",
      ];
    }

    if (landingPage) {
      title = landingPage.title;
      description = landingPage.description;
    }

    if (page > 1) {
      title = title.replace(" | InstantClinic", ` — P${page} | InstantClinic`);
      description = `Page ${page}. ${description}`;
    }

    // Empty city/specialty results are not useful landing pages. Keep their own
    // canonical URL while noindexing them until real matching doctors exist.
    // Pages with their own written copy stay indexable even before a doctor matches.
    const emptyFilter = !loading && !landingPage && (mode === "specialty" || mode === "city") && filtered.length === 0;
    const canonical = pageUrl(page);

    // Search/filter URLs, empty location/specialty pages and invalid pages should not index.
    const noindex =
      !!query ||
      emptyFilter ||
      (!loading && pageOutOfRange);
    setRobots(noindex ? "noindex, follow" : "index, follow");

    // rel=prev / rel=next for paginated series
    setPrevNextLinks(
      page > 1 ? pageUrl(page - 1) : null,
      !loading && page < totalPages ? pageUrl(page + 1) : null,
    );

    // Physician schema inside ItemList — only the current page's doctors.
    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: paginated.map((d, i) => ({
        "@type": "ListItem",
        position: (page - 1) * PAGE_SIZE + i + 1,
        item: {
          "@type": "Physician",
          "@id": `${SITE}/d/${d.id}`,
          url: `${SITE}/d/${d.id}`,
          name: `${drName(d.full_name)}`,
          ...(d.specialty ? { medicalSpecialty: d.specialty } : {}),
          ...(d.photo_url ? { image: d.photo_url } : {}),
          ...(d.address
            ? { address: { "@type": "PostalAddress", streetAddress: d.address } }
            : {}),
          ...(d.consultation_fee
            ? { priceRange: `₹${Number(d.consultation_fee).toLocaleString("en-IN")}` }
            : {}),
        },
      })),
    };

    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Doctors", item: `${SITE}/doctors` },
        ...(label
          ? [{ "@type": "ListItem", position: 3, name: label, item: baseCanonical }]
          : []),
      ],
    };

    const subject =
      specMeta ? `a ${specMeta.label} specialist`
      : mode === "city" && label ? `a doctor in ${label}`
      : "a doctor";

    // MedicalSpecialty / MedicalWebPage schemas only on the specialty page (page 1).
    const medicalWebPage = specMeta && page === 1 ? {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      url: baseCanonical,
      name: `${specMeta.label} Doctors on InstantClinic`,
      description: specMeta.tagline,
      inLanguage: "en-IN",
      about: {
        "@type": "MedicalSpecialty",
        name: specMeta.label,
        code: {
          "@type": "MedicalCode",
          codingSystem: "Schema.org MedicalSpecialty",
          codeValue: specMeta.schemaSpecialty,
        },
      },
      audience: { "@type": "MedicalAudience", audienceType: "Patient" },
      lastReviewed: new Date().toISOString().slice(0, 10),
      significantLink: [
        `${SITE}/doctors`,
        `${SITE}/about`,
      ],
    } : null;

    const serviceSchema = specMeta && page === 1 ? {
      "@context": "https://schema.org",
      "@type": "MedicalService",
      name: `Online ${specMeta.label} Consultation`,
      serviceType: `${specMeta.label} tele-consultation`,
      provider: { "@type": "Organization", name: "InstantClinic", url: SITE },
      areaServed: { "@type": "Country", name: "India" },
      availableChannel: {
        "@type": "ServiceChannel",
        serviceUrl: baseCanonical,
        availableLanguage: ["English", "Hindi"],
      },
      ...(specMeta.conditions.length
        ? { relevantSpecialty: { "@type": "MedicalSpecialty", name: specMeta.label } }
        : {}),
    } : null;

    // FAQ schema mirrors the questions shown on the page; page 1 only.
    const faqPage = page === 1 ? faqSchema(faqs) : null;

    // Pick a hero image for og:image — first doctor photo if any, else site logo.
    const ogImage =
      paginated.find((d) => d.photo_url)?.photo_url ||
      `${SITE}/og-image.jpg`;

    applySeo({
      title,
      description,
      canonical,
      robots: noindex
        ? "noindex, follow"
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      image: ogImage,
      type: specMeta ? "profile" : "website",
      keywords,
      siteName: "InstantClinic",
      locale: "en_IN",
      twitterSite: "@instantclinic",
      jsonLd: [
        itemList,
        breadcrumb,
        ...(medicalWebPage ? [medicalWebPage] : []),
        ...(serviceSchema ? [serviceSchema] : []),
        ...(faqPage ? [faqPage] : []),
      ],

      extraMeta: {
        "geo.region": "IN",
        "geo.placename": mode === "city" && label ? label : "India",
        "geo.position": "20.5937;78.9629",
        ICBM: "20.5937, 78.9629",
        language: "en-IN",
        "content-language": "en-IN",
        rating: "General",
        distribution: "global",
        coverage: "Worldwide",
        "revisit-after": "3 days",
        author: "InstantClinic",
        publisher: "InstantClinic",
        "DC.language": "en-IN",
        "DC.publisher": "InstantClinic",
        "DC.subject": specMeta ? specMeta.label : "Online doctor consultation",
        "DC.type": "Service",
        ...(specMeta
          ? {
              "medical.specialty": specMeta.label,
              "medical.conditions": specMeta.conditions.join(", "),
              "medical.procedures": specMeta.procedures.join(", "),
            }
          : {}),
      },
      extraProperty: {
        "article:section": specMeta ? specMeta.label : "Doctors",
        "article:tag": (specMeta ? specMeta.synonyms.join(", ") : "doctors, online consultation"),
        "og:locale:alternate": "hi_IN",
        ...(specMeta ? { "profile:username": `${specMeta.label}-doctors` } : {}),
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, label, slug, filtered.length, loading, page, totalPages, pageOutOfRange, query]);




  // Redirect /page/1 → base (canonical form). Also redirect invalid page tokens.
  if (pageParam && (!pageIsValid || parsedPage === 1)) {
    return <Navigate to={basePath} replace />;
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gradient-soft pt-32 pb-12 lg:pb-20">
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
            {mode === "all" && "Find a doctor near you — doctors across India, registration details on profiles"}
            {landing && landing.h1}
            {!landing && mode === "specialty" && label && `${label} doctors near you — online & in-clinic`}
            {!landing && mode === "city" && label && `Doctors in ${label} — book online or in-clinic`}
          </h1>
          <p className={`text-muted-foreground mt-3 ${landing ? "max-w-3xl leading-relaxed" : "max-w-2xl"}`}>
            {landing
              ? landing.intro
              : mode === "specialty" && label
              ? `Browse ${label} doctor profiles across India, compare listed fees and check available video or in-clinic appointment slots.`
              : mode === "city" && label
              ? `Browse doctor profiles in ${label}, compare consultation fees and check each doctor’s listed availability for online or in-clinic appointments.`
              : `Looking for a doctor near me? Browse doctor profiles across India, compare fees and check appointment availability.`}
          </p>

          <form
            role="search"
            className="mt-6 flex gap-2 max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              const v = (new FormData(e.currentTarget).get("q") as string) ?? "";
              setSearchParams(v.trim() ? { q: v.trim() } : {});
            }}
          >
            <Input
              name="q"
              defaultValue={query}
              key={query}
              placeholder="Search by doctor name, specialty or city"
              aria-label="Search doctors"
              className="h-11"
            />
            <Button type="submit" className="h-11">Search</Button>
            {query && (
              <Button type="button" variant="ghost" className="h-11" onClick={() => setSearchParams({})}>
                Clear
              </Button>
            )}
          </form>
          {query && !loading && (
            <p className="mt-3 text-sm text-muted-foreground">
              {filtered.length} result{filtered.length === 1 ? "" : "s"} for “{query}”
            </p>
          )}



          {loading ? (
            <div className="mt-12 grid place-items-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <>
              <section className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginated.map((d) => (
                  <Link key={d.id} to={doctorPath(d.id, d.full_name)} className="block">
                    <Card className="p-5 h-full hover:shadow-elegant transition-shadow">
                      <div className="flex gap-3">
                        <Avatar className="w-14 h-14 ring-2 ring-border">
                          {d.photo_url && <AvatarImage src={d.photo_url} alt={`${drName(d.full_name)}`} className="object-cover" />}
                          <AvatarFallback className="bg-gradient-hero text-primary-foreground"><Stethoscope className="w-5 h-5" /></AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold truncate">{drName(d.full_name)}</h2>
                          {d.specialty && <p className="text-sm text-primary truncate">{d.specialty}</p>}
                          {d.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" /> {d.address}
                            </p>
                          )}
                          {(d.experience_years || isVerifiedDoctor(d)) && (
                            <div className="flex items-center gap-2 mt-1">
                              {d.experience_years ? (
                                <span className="text-xs text-muted-foreground">{d.experience_years}+ yrs</span>
                              ) : null}
                              {isVerifiedDoctor(d) && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">Registration verified</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isVerifiedDoctor(d) && <Badge variant="secondary">✓ Verified</Badge>}
                        </div>
                        {d.consultation_fee ? (
                          <span className="text-sm font-semibold flex items-center">
                            <IndianRupee className="w-3.5 h-3.5" />{Number(d.consultation_fee).toLocaleString("en-IN")}
                          </span>
                        ) : null}
                      </div>
                    </Card>
                  </Link>
                ))}
                {paginated.length === 0 && (
                  <Card className="p-8 text-center sm:col-span-2 lg:col-span-3">
                    <p className="text-muted-foreground">
                      {pageOutOfRange
                        ? `Page ${page} is out of range. There are only ${totalPages} page${totalPages === 1 ? "" : "s"} of results.`
                        : landing
                        ? "Is page ke liye abhi koi doctor listed nahi hai. Aap baaki doctors dekh sakte hain."
                        : "No doctors are listed for this filter yet."}
                    </p>
                    <Link to={pageOutOfRange ? basePath : "/doctors"} className="inline-block mt-4">
                      <Button variant="hero">
                        {pageOutOfRange ? "Back to page 1" : "Browse all doctors"} <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </Card>
                )}
              </section>

              {totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2 flex-wrap">
                  {page > 1 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link to={pageUrl(page - 1)} rel="prev" aria-label="Previous page">
                        <ChevronLeft className="w-4 h-4" /> Previous
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled><ChevronLeft className="w-4 h-4" /> Previous</Button>
                  )}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    n === page ? (
                      <Button key={n} variant="default" size="sm" aria-current="page" disabled>{n}</Button>
                    ) : (
                      <Button key={n} asChild variant="ghost" size="sm">
                        <Link to={pageUrl(n)} aria-label={`Page ${n}`}>{n}</Link>
                      </Button>
                    )
                  ))}
                  {page < totalPages ? (
                    <Button asChild variant="outline" size="sm">
                      <Link to={pageUrl(page + 1)} rel="next" aria-label="Next page">
                        Next <ChevronRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled>Next <ChevronRight className="w-4 h-4" /></Button>
                  )}
                </nav>
              )}

            </>
          )}

          {landing && (
            <div className="mt-14 space-y-10">
              {landing.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="font-display text-2xl font-semibold mb-3">{sec.heading}</h2>
                  {sec.body && <p className="text-muted-foreground max-w-3xl">{sec.body}</p>}
                  {sec.items && (sec.ordered ? (
                    <ol className="mt-3 list-decimal pl-5 space-y-1.5 text-muted-foreground">
                      {sec.items.map((it) => <li key={it}>{it}</li>)}
                    </ol>
                  ) : (
                    <ul className="mt-3 list-disc pl-5 space-y-1.5 text-muted-foreground">
                      {sec.items.map((it) => <li key={it}>{it}</li>)}
                    </ul>
                  ))}
                  {sec.dynamicLinks === "specialties" && crossLinkSpecialties.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {crossLinkSpecialties.map((sp) => (
                        <li key={sp}>
                          <Link to={`/doctors/specialty/${slugify(sp)}`}>
                            <Badge variant="secondary" className="text-sm py-1.5 px-3 hover:bg-primary hover:text-primary-foreground transition-colors">
                              {sp} doctors
                            </Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sec.link && (
                    <Link to={sec.link.to} className="mt-3 inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4">
                      {sec.link.label} <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                  {sec.note && <p className="mt-3 text-sm text-muted-foreground italic">{sec.note}</p>}
                </section>
              ))}
            </div>
          )}

          {!loading && page === 1 && (
            <>
              {/* Cross-link: specialty page → cities where this specialty is available */}
              {mode === "specialty" && label && crossLinkCities.length > 0 && (
                <section className="mt-14">
                  <h2 className="font-display text-2xl font-semibold mb-4">{label} doctors by city</h2>
                  <ul className="flex flex-wrap gap-2">
                    {crossLinkCities.map((c) => (
                      <li key={c}>
                        <Link to={`/doctors/in/${slugify(c)}`}>
                          <Badge variant="secondary" className="text-sm py-1.5 px-3 hover:bg-primary hover:text-primary-foreground transition-colors">
                            {label} doctors in {c}
                          </Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Cross-link: city page → specialties available in this city */}
              {mode === "city" && label && !landing && crossLinkSpecialties.length > 0 && (
                <section className="mt-14">
                  <h2 className="font-display text-2xl font-semibold mb-4">Specialties available in {label}</h2>
                  <ul className="flex flex-wrap gap-2">
                    {crossLinkSpecialties.map((s) => (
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

              <section className="mt-14">
                <LocalBusinessCard />
              </section>
            </>
          )}

          {page === 1 && (landing || !loading) && (
              <section className="mt-14">

                <h2 className="font-display text-2xl font-semibold mb-4">Frequently asked questions</h2>
                <div className="space-y-3">
                  {faqs.map((f) => (
                    <Card key={f.q} className="p-5">
                      <h3 className="font-semibold">{f.q}</h3>
                      <p className="text-sm text-muted-foreground mt-2">{f.a}</p>
                    </Card>
                  ))}
                </div>
              </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default BrowseDoctors;
