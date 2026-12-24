import { drName } from "@/lib/doctorName";
import NoIndex from "@/components/NoIndex";
import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { waDigits, waLink } from "@/lib/whatsapp";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Stethoscope, MapPin, IndianRupee, ArrowRight, QrCode, Copy, MessageCircle, Clock, Building2, Video, HelpCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import { analytics } from "@/lib/analytics";
import { doctorPath } from "@/lib/doctorSlug";
import { doctorSeo } from "@/lib/doctorSeo";
import { slugifyFilter } from "@/lib/seoLanding";
import { SITE_URL, medicalClinicSchema, organizationSchema } from "@/lib/seoHelpers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import DoctorRecruitCta from "@/components/site/DoctorRecruitCta";
import DoctorReviews from "@/components/DoctorReviews";

const buildFaqs = (doc: any) => {
  const name = `${drName(doc.full_name ?? doc.profile?.full_name ?? "")}`.trim();
  const specialty = doc.specialty || "general medicine";
  const fee = doc.consultation_fee ? `₹${Number(doc.consultation_fee).toLocaleString("en-IN")}` : "the listed consultation fee";
  const address = doc.address || "the clinic address shown on this page";
  const hours = doc.clinic_visit_hours || "the visit hours listed on this page";
  return [
    {
      q: `How do I book an appointment with ${name}?`,
      a: `You can book an online video consultation or an in-clinic visit with ${name} directly on this page using the "Book online consult" or "Book clinic visit" buttons. You'll get an instant confirmation on InstantClinic.`,
    },
    {
      q: `What is ${name}'s consultation fee?`,
      a: `${name}'s consultation fee is ${fee}. You can pay securely using UPI (GPay, PhonePe, Paytm) by scanning the QR code on this profile.`,
    },
    {
      q: `What is ${name}'s specialty and qualifications?`,
      a: `${name} specializes in ${specialty}${doc.qualifications ? ` and holds the following qualifications: ${doc.qualifications}` : ""}. ${doc.experience_years ? `With ${doc.experience_years}+ years of experience, ` : ""}${name} is a verified doctor on InstantClinic${doc.registration_no ? ` (Reg. No. ${doc.registration_no})` : ""}${doc.mci_verified ? " and MCI verified" : ""}.`,
    },
    {
      q: `Where is ${name}'s clinic located?`,
      a: `${name}'s clinic is at ${address}. Visit hours: ${hours}. You can open the location directly in Google Maps from this page.`,
    },
    {
      q: `Can I consult ${name} online over video?`,
      a: `Yes. ${name} offers online video consultations on InstantClinic. Pick a slot, pay the fee, and join the secure video call from your browser at the booked time — no app install required.`,
    },
    {
      q: `How can I contact ${name} on WhatsApp?`,
      a: doc.whatsapp_phone
        ? `You can chat with ${name} directly on WhatsApp using the "Chat on WhatsApp" button on this profile.`
        : `${name} can be reached after booking a consultation through InstantClinic.`,
    },

  ];
};

const mergeDoctor = (doc: any) => ({ ...doc, profile: { full_name: doc.full_name, phone: null } });

/** Doctor record embedded by prerender.plugin.ts in the static HTML. */
const readPrerenderedDoctor = (id?: string) => {
  if (!id || typeof document === "undefined") return null;
  try {
    const el = document.getElementById("doctor-prerender-data");
    if (!el?.textContent) return null;
    const doc = JSON.parse(el.textContent);
    if (!doc?.full_name || String(doc.id) !== String(id)) return null;
    return mergeDoctor(doc);
  } catch { return null; }
};

const applyDoctorSeo = (doc: any) => {
  if (!doc?.full_name) return;
  const { name, city, title, description: desc, canonical, physician } = doctorSeo(doc);
  const keywords = [
    name, doc.full_name, `${name} InstantClinic`, `${doc.full_name} InstantClinic`,
    `${name} doctor`, `${name} contact`, `${name} reviews`, `${name} clinic address`,
    `${name} book appointment online`, `${name} appointment`, `${name} online consultation`,
    doc.specialty, doc.specialty && `${doc.specialty} doctor`, doc.specialty && `best ${doc.specialty}`,
    city && `${doc.specialty ?? "doctor"} in ${city}`, city && `${name} ${city}`,
    doc.qualifications, "book doctor appointment", "online doctor consultation", "InstantClinic",
  ].filter(Boolean) as string[];
  const faqs = buildFaqs(mergeDoctor(doc));
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  const breadcrumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Doctors", item: `${SITE_URL}/doctors` },
    ...(doc.specialty ? [{ "@type": "ListItem", position: 3, name: `${doc.specialty} doctors`,
      item: `${SITE_URL}/doctors/specialty/${doc.specialty.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` }] : []),
    { "@type": "ListItem", position: doc.specialty ? 4 : 3, name, item: canonical } ] };
  const clinicLd = (doc.address || doc.clinic_map_url) ? medicalClinicSchema({
    name: `${name} Clinic`, url: canonical, image: doc.photo_url || undefined,
    telephone: doc.whatsapp_phone || undefined, address: doc.address || undefined,
    city: city || undefined, hasMap: doc.clinic_map_url || undefined,
    openingHours: doc.clinic_visit_hours || undefined,
    priceRange: doc.consultation_fee ? "₹₹" : undefined }) : null;
  physician["@id"] = `${canonical}#physician`;
  const medWebPage = { "@context": "https://schema.org", "@type": "MedicalWebPage", "@id": canonical,
    name: title, url: canonical, description: desc, inLanguage: "en-IN",
    mainEntity: { "@id": `${canonical}#physician` },
    audience: { "@type": "MedicalAudience", audienceType: "Patient" },
    about: doc.specialty ? { "@type": "MedicalSpecialty", name: doc.specialty } : undefined };
  applySeo({ title, description: desc, canonical, image: doc.photo_url || undefined, type: "profile",
    keywords, jsonLd: [organizationSchema, medWebPage, physician, ...(clinicLd ? [clinicLd] : []), faqLd, breadcrumbLd] });
};

const DoctorPublic = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  // Hydrate from the prerendered record so the first React render already
  // shows the real profile (and its SEO) instead of a spinner/not-found.
  const [doctor, setDoctor] = useState<any>(() => readPrerenderedDoctor(id));
  const [loading, setLoading] = useState(() => !readPrerenderedDoctor(id));
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    if (!id) return;
    const prerendered = readPrerenderedDoctor(id);
    if (prerendered) {
      setDoctor(prerendered);
      setLoading(false);
      applyDoctorSeo(prerendered);
    } else {
      setDoctor((prev: any) => (prev && String(prev.id) === String(id) ? prev : null));
      setLoading(true);
    }
    setFetchFailed(false);
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", {
        body: { doctorId: id },
      });
      if (cancelled) return;
      const doc = !error ? (data as { doctor?: any })?.doctor : null;
      if (doc) {
        setDoctor(mergeDoctor(doc));
        analytics.doctorViewed({
          doctor_id: doc.id,
          doctor_name: doc.full_name,
          specialty: doc.specialty || undefined,
          value: doc.consultation_fee ? Number(doc.consultation_fee) : undefined,
        });
        const wanted = doctorPath(doc.id, doc.full_name);
        if (doc.full_name && location.pathname !== wanted) {
          navigate(`${wanted}${location.search}`, { replace: true });
        }
        applyDoctorSeo(doc);
      } else if (error && !prerendered) {
        // Transient failure, not proof the doctor is gone: no noindex.
        setFetchFailed(true);
      }
      // On error/empty with prerendered data, keep showing that profile.
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!doctor && fetchFailed) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">Profile temporarily unavailable</h1>
          <p className="text-muted-foreground text-sm mb-6">Please try again in a moment.</p>
          <Button variant="hero" onClick={() => window.location.reload()}>Retry</Button>
        </Card>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <NoIndex /><h1 className="font-display text-2xl font-semibold mb-2">Doctor not found</h1>
          <p className="text-muted-foreground text-sm mb-6">
            This profile may be pending approval or no longer available.
          </p>
          <Link to="/"><Button variant="hero">Back to home</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-soft py-12 lg:py-20">
      <div className="container max-w-3xl">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">
          ← InstantClinic
        </Link>
        <Card className="p-8 lg:p-10">
          <div className="flex items-start gap-5">
            <Avatar className="w-20 h-20 lg:w-24 lg:h-24 ring-2 ring-border shadow-soft shrink-0">
              {doctor.photo_url && <AvatarImage src={doctor.photo_url} alt={`${drName(doctor.profile?.full_name)}`} className="object-cover" />}
              <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                <Stethoscope className="w-7 h-7" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight">
                {drName(doctor.profile?.full_name)}
                {doctor.specialty ? ` — ${doctor.specialty}` : ""}
              </h1>
              {doctor.specialty && (
                <h2 className="text-primary font-medium mt-1 text-base">
                  {doctor.specialty} consultant on InstantClinic
                </h2>
              )}
              <p className="text-sm text-muted-foreground mt-1">{doctor.qualifications}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge className="bg-primary text-primary-foreground">✓ Verified by InstantClinic</Badge>
                {doctor.mci_verified && (
                  <Badge variant="outline" className="border-primary/30 text-primary">MCI Verified</Badge>
                )}
              </div>
            </div>
          </div>

          <p className="sr-only">
            Book an online video or in-clinic consultation with {drName(doctor.profile?.full_name)}
            {doctor.specialty ? `, ${doctor.specialty}` : ""}
            {doctor.address ? ` in ${doctor.address}` : ""}. Verified doctor on InstantClinic.
          </p>

          {doctor.bio && (
            <section className="mt-8">
              <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                About {drName(doctor.profile?.full_name)}
              </h2>
              <p className="text-foreground/90 leading-relaxed">{doctor.bio}</p>
            </section>
          )}

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-muted/50">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Reg. number</div>
              <div className="font-semibold">{doctor.registration_no}</div>
            </div>
            <div className="p-4 rounded-2xl bg-muted/50">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Experience</div>
              <div className="font-semibold">{doctor.experience_years ? `${doctor.experience_years}+ years` : "—"}</div>
            </div>
            <div className="p-4 rounded-2xl bg-muted/50">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Consultation fee</div>
              <div className="font-semibold flex items-center">
                <IndianRupee className="w-4 h-4" />
                {Number(doctor.consultation_fee || 0).toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {(doctor.address || doctor.clinic_map_url || doctor.clinic_visit_hours) && (
            <div className="mt-4 p-4 rounded-2xl bg-muted/50 space-y-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm">Visit {drName(doctor.profile?.full_name)}'s clinic in person</h2>
              </div>
              {doctor.address && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="text-sm">{doctor.address}</div>
                </div>
              )}
              {doctor.clinic_visit_hours && (
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="text-sm">{doctor.clinic_visit_hours}</div>
                </div>
              )}
              {doctor.clinic_map_url && (
                <a href={doctor.clinic_map_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="soft" size="sm" className="rounded-full">
                    <MapPin className="w-4 h-4" /> Open in Google Maps
                  </Button>
                </a>
              )}
            </div>
          )}

          {(doctor.instagram_url || doctor.facebook_url || doctor.youtube_url) && (
            <div className="mt-4 p-4 rounded-2xl bg-muted/50">
              <h2 className="font-semibold text-sm mb-3">Follow {drName(doctor.profile?.full_name)}</h2>
              <div className="flex flex-wrap gap-2">
                {doctor.instagram_url && (
                  <a href={doctor.instagram_url} target="_blank" rel="noopener noreferrer nofollow">
                    <Button variant="outline" size="sm" className="rounded-full">
                      <ExternalLink className="w-4 h-4" /> Instagram
                    </Button>
                  </a>
                )}
                {doctor.facebook_url && (
                  <a href={doctor.facebook_url} target="_blank" rel="noopener noreferrer nofollow">
                    <Button variant="outline" size="sm" className="rounded-full">
                      <ExternalLink className="w-4 h-4" /> Facebook
                    </Button>
                  </a>
                )}
                {doctor.youtube_url && (
                  <a href={doctor.youtube_url} target="_blank" rel="noopener noreferrer nofollow">
                    <Button variant="outline" size="sm" className="rounded-full">
                      <ExternalLink className="w-4 h-4" /> YouTube
                    </Button>
                  </a>
                )}
              </div>
            </div>
          )}




          <div className="mt-10 flex flex-wrap gap-3">
            <Link to={`/patient/doctors?doctor=${doctor.id}`} className="flex-1 min-w-[200px]">
              <Button variant="hero" size="lg" className="w-full rounded-full">
                <Video className="w-4 h-4" /> Book online consult
              </Button>
            </Link>
            {(doctor.address || doctor.clinic_map_url || doctor.clinic_visit_hours) && (
              <Link to={`/patient/doctors?doctor=${doctor.id}&visit=clinic`} className="flex-1 min-w-[200px]">
                <Button variant="soft" size="lg" className="w-full rounded-full">
                  <Building2 className="w-4 h-4" /> Book clinic visit
                </Button>
              </Link>
            )}
            {(() => {
              const digits = waDigits(doctor.whatsapp_phone, doctor.profile?.phone);
              if (!digits) return null;
              return (
                <a
                  href={waLink(digits, `Hi ${drName(doctor.profile?.full_name ?? "")}, I'd like to book a consultation via InstantClinic.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[200px]"
                >
                  <Button size="lg" className="w-full rounded-full bg-[hsl(142_70%_45%)] text-white hover:bg-[hsl(142_70%_40%)]">
                    <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                  </Button>
                </a>
              );
            })()}
          </div>

          <DoctorReviews doctorId={doctor.id} doctorName={doctor.profile?.full_name ?? undefined} />

          <section className="mt-10" aria-labelledby="faq-heading">
            <div className="flex items-center gap-2 mb-3">
              <HelpCircle className="w-4 h-4 text-primary" />
              <h2 id="faq-heading" className="font-display text-xl font-semibold">
                FAQs about {drName(doctor.profile?.full_name)}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Common questions patients ask about consulting {drName(doctor.profile?.full_name)}
              {doctor.specialty ? ` (${doctor.specialty})` : ""} on InstantClinic.
            </p>
            <Accordion type="single" collapsible className="w-full">
              {buildFaqs(doctor).map((f, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left">
                    <h3 className="text-sm font-medium">{f.q}</h3>
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-foreground/90 leading-relaxed">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </Card>

        <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Related doctors">
          {doctor.specialty && (
            <Link to={`/doctors/specialty/${slugifyFilter(doctor.specialty)}`} className="text-primary hover:underline">
              More {doctor.specialty} doctors
            </Link>
          )}
          {doctorSeo(doctor).city && (
            <Link to={`/doctors/in/${slugifyFilter(doctorSeo(doctor).city)}`} className="text-primary hover:underline">
              Doctors in {doctorSeo(doctor).city}
            </Link>
          )}
          <Link to="/doctors" className="text-primary hover:underline">All verified doctors</Link>
          <Link to="/online-consultation" className="text-primary hover:underline">Online consultation</Link>
        </nav>

        <DoctorRecruitCta className="mt-8" />

        <p className="text-center text-xs text-muted-foreground mt-6">
          Sign in or sign up as a patient to book a video consultation.
        </p>
      </div>
    </main>
  );
};

export default DoctorPublic;
