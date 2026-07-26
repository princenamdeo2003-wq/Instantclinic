import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { waDigits, waLink } from "@/lib/whatsapp";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Stethoscope, MapPin, IndianRupee, ArrowRight, QrCode, Copy, MessageCircle, Clock, Building2, Video, HelpCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import { SITE_URL, medicalClinicSchema, organizationSchema } from "@/lib/seoHelpers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import DoctorReviews from "@/components/DoctorReviews";

const buildFaqs = (doc: any) => {
  const name = `Dr. ${doc.full_name ?? doc.profile?.full_name ?? ""}`.trim();
  const specialty = doc.specialty || "general medicine";
  const fee = doc.consultation_fee ? `₹${Number(doc.consultation_fee).toLocaleString("en-IN")}` : "the listed consultation fee";
  const address = doc.address || "the clinic address shown on this page";
  const hours = doc.clinic_visit_hours || "the visit hours listed on this page";
  return [
    {
      q: `How do I book an appointment with ${name}?`,
      a: `You can book an online video consultation or an in-clinic visit with ${name} directly on this page using the "Book online consult" or "Book clinic visit" buttons. You'll get an instant confirmation on Instant Clinic.`,
    },
    {
      q: `What is ${name}'s consultation fee?`,
      a: `${name}'s consultation fee is ${fee}. You can pay securely using UPI (GPay, PhonePe, Paytm) by scanning the QR code on this profile.`,
    },
    {
      q: `What is ${name}'s specialty and qualifications?`,
      a: `${name} specializes in ${specialty}${doc.qualifications ? ` and holds the following qualifications: ${doc.qualifications}` : ""}. ${doc.experience_years ? `With ${doc.experience_years}+ years of experience, ` : ""}${name} is a verified doctor on Instant Clinic${doc.registration_no ? ` (Reg. No. ${doc.registration_no})` : ""}${doc.mci_verified ? " and MCI verified" : ""}.`,
    },
    {
      q: `Where is ${name}'s clinic located?`,
      a: `${name}'s clinic is at ${address}. Visit hours: ${hours}. You can open the location directly in Google Maps from this page.`,
    },
    {
      q: `Can I consult ${name} online over video?`,
      a: `Yes. ${name} offers online video consultations on Instant Clinic. Pick a slot, pay the fee, and join the secure video call from your browser at the booked time — no app install required.`,
    },
    {
      q: `How can I contact ${name} on WhatsApp?`,
      a: doc.profile?.phone || doc.phone
        ? `You can chat with ${name} directly on WhatsApp using the "Chat on WhatsApp" button on this profile.`
        : `${name} can be reached after booking a consultation through Instant Clinic.`,
    },
  ];
};

const DoctorPublic = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", {
        body: { doctorId: id },
      });

      if (!error && (data as { doctor?: any })?.doctor) {
        const doc = (data as { doctor: any }).doctor;
        const merged = {
          ...doc,
          profile: {
            full_name: doc.full_name,
            phone: doc.phone ?? null,
          },
        };
        setDoctor(merged);
        if (doc.full_name) {
          const name = `Dr. ${doc.full_name}`;
          const specialty = doc.specialty ? `${doc.specialty} · ` : "";
          const city = (doc.address || "").split(",").map((s: string) => s.trim()).filter(Boolean).slice(-2, -1)[0] || (doc.address || "").split(",").map((s: string) => s.trim()).filter(Boolean).slice(-1)[0] || "";
          const titleCity = city ? ` in ${city}` : "";
          const specForTitle = doc.specialty || "General Physician";
          // keep title under 60 chars; conditionally drop city if it would exceed
          const baseTitle = `${name} | Online Doctor | Instant Clinic`;
          const titleWithCity = `${name} | Online Doctor${titleCity} | Instant Clinic`;
          const title = titleWithCity.length <= 60 ? titleWithCity : baseTitle;
          const rawDesc = `Consult ${name}, experienced ${specForTitle} doctor${city ? ` in ${city}` : ""} via Instant Clinic. Book online consultation, digital prescription, and follow-up care instantly.`;
          const desc = rawDesc.length > 157 ? `${rawDesc.slice(0, 157).trimEnd()}…` : rawDesc;
          const canonical = `${SITE_URL}/d/${doc.id}`;
          const physician: Record<string, any> = {
            "@context": "https://schema.org",
            "@type": "Physician",
            name,
            url: canonical,
            image: doc.photo_url || undefined,
            medicalSpecialty: doc.specialty || undefined,
            description: doc.bio || undefined,
            identifier: doc.registration_no || undefined,
            knowsLanguage: ["English", "Hindi"],
            sameAs: [doc.instagram_url, doc.facebook_url, doc.youtube_url].filter(Boolean),
            priceRange: doc.consultation_fee ? `₹${doc.consultation_fee}` : undefined,
            memberOf: { "@type": "MedicalOrganization", name: "Instant Clinic", url: SITE_URL },
            availableService: [
              {
                "@type": "MedicalProcedure",
                name: "Online Video Consultation",
                procedureType: "https://schema.org/TherapeuticProcedure",
              },
              {
                "@type": "MedicalProcedure",
                name: "Digital Prescription",
                procedureType: "https://schema.org/TherapeuticProcedure",
              },
            ],
            makesOffer: doc.consultation_fee
              ? {
                  "@type": "Offer",
                  price: String(doc.consultation_fee),
                  priceCurrency: "INR",
                  availability: "https://schema.org/InStock",
                  url: canonical,
                  itemOffered: { "@type": "Service", name: "Doctor Consultation" },
                }
              : undefined,
          };
          if (doc.address || doc.clinic_map_url || city) {
            physician.address = {
              "@type": "PostalAddress",
              streetAddress: doc.address || undefined,
              addressLocality: city || undefined,
              addressCountry: "India",
            };
            physician.hasMap = doc.clinic_map_url || undefined;
          }

          if (doc.clinic_visit_hours) physician.openingHours = doc.clinic_visit_hours;
          // city already computed above
          const keywords = [
            name,
            `${name} doctor`,
            `${name} appointment`,
            `${name} online consultation`,
            doc.specialty,
            doc.specialty && `${doc.specialty} doctor`,
            doc.specialty && `best ${doc.specialty}`,
            city && `${doc.specialty ?? "doctor"} in ${city}`,
            city && `${name} ${city}`,
            doc.qualifications,
            "book doctor appointment",
            "online doctor consultation",
            "Instant Clinic",
          ].filter(Boolean) as string[];
          const faqs = buildFaqs({ ...doc, profile: merged.profile });
          const faqLd = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          };
          const breadcrumbLd = {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Doctors", item: `${SITE_URL}/doctors` },
              ...(doc.specialty
                ? [{
                    "@type": "ListItem",
                    position: 3,
                    name: `${doc.specialty} doctors`,
                    item: `${SITE_URL}/doctors/specialty/${doc.specialty.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
                  }]
                : []),
              { "@type": "ListItem", position: doc.specialty ? 4 : 3, name, item: canonical },
            ],
          };
          const clinicLd = (doc.address || doc.clinic_map_url)
            ? medicalClinicSchema({
                name: `${name} Clinic`,
                url: canonical,
                image: doc.photo_url || undefined,
                telephone: doc.phone || undefined,
                address: doc.address || undefined,
                city: city || undefined,
                hasMap: doc.clinic_map_url || undefined,
                openingHours: doc.clinic_visit_hours || undefined,
                priceRange: doc.consultation_fee ? "₹₹" : undefined,
              })
            : null;
          physician["@id"] = `${canonical}#physician`;
          const medWebPage = {
            "@context": "https://schema.org",
            "@type": "MedicalWebPage",
            "@id": canonical,
            name: title,
            url: canonical,
            description: desc,
            inLanguage: "en-IN",
            mainEntity: { "@id": `${canonical}#physician` },
            audience: { "@type": "MedicalAudience", audienceType: "Patient" },
            about: doc.specialty ? { "@type": "MedicalSpecialty", name: doc.specialty } : undefined,
          };
          applySeo({
            title,
            description: desc,
            canonical,
            image: doc.photo_url || undefined,
            type: "profile",
            keywords,
            jsonLd: [organizationSchema, medWebPage, physician, ...(clinicLd ? [clinicLd] : []), faqLd, breadcrumbLd],
          });
        }
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">Doctor not found</h1>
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
          ← Instant Clinic
        </Link>
        <Card className="p-8 lg:p-10">
          <div className="flex items-start gap-5">
            <Avatar className="w-20 h-20 lg:w-24 lg:h-24 ring-2 ring-border shadow-soft shrink-0">
              {doctor.photo_url && <AvatarImage src={doctor.photo_url} alt={`Dr. ${doctor.profile?.full_name}`} className="object-cover" />}
              <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                <Stethoscope className="w-7 h-7" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight">
                Dr. {doctor.profile?.full_name}
                {doctor.specialty ? ` — ${doctor.specialty}` : ""}
              </h1>
              {doctor.specialty && (
                <h2 className="text-primary font-medium mt-1 text-base">
                  {doctor.specialty} consultant on Instant Clinic
                </h2>
              )}
              <p className="text-sm text-muted-foreground mt-1">{doctor.qualifications}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge className="bg-primary text-primary-foreground">✓ Verified by Instant Clinic</Badge>
                {doctor.mci_verified && (
                  <Badge variant="outline" className="border-primary/30 text-primary">MCI Verified</Badge>
                )}
              </div>
            </div>
          </div>

          <p className="sr-only">
            Book an online video or in-clinic consultation with Dr. {doctor.profile?.full_name}
            {doctor.specialty ? `, ${doctor.specialty}` : ""}
            {doctor.address ? ` in ${doctor.address}` : ""}. Verified doctor on Instant Clinic.
          </p>

          {doctor.bio && (
            <section className="mt-8">
              <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                About Dr. {doctor.profile?.full_name}
              </h2>
              <p className="text-foreground/90 leading-relaxed">{doctor.bio}</p>
            </section>
          )}

          <div className="mt-8 grid sm:grid-cols-3 gap-4">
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
                <h2 className="font-semibold text-sm">Visit Dr. {doctor.profile?.full_name}'s clinic in person</h2>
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
              <h2 className="font-semibold text-sm mb-3">Follow Dr. {doctor.profile?.full_name}</h2>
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

          {(doctor.upi_id || doctor.payment_qr_url) && (
            <div className="mt-4 p-5 rounded-2xl border bg-gradient-to-br from-primary/5 to-accent/5">
              <div className="flex items-center gap-2 mb-3">
                <QrCode className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm">Pay Dr. {doctor.profile?.full_name}'s consultation fee</h2>
              </div>
              <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                {doctor.payment_qr_url && (
                  <div className="w-40 h-40 rounded-xl bg-background border p-2 shrink-0">
                    <img
                      src={doctor.payment_qr_url}
                      alt="Doctor payment QR code"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="flex-1 space-y-3 w-full">
                  {doctor.upi_id && (
                    <div>
                      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">UPI ID</div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="px-2 py-1 rounded-md bg-muted text-sm font-mono break-all">
                          {doctor.upi_id}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await navigator.clipboard.writeText(doctor.upi_id);
                            toast.success("UPI ID copied");
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </Button>
                      </div>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Scan the QR with any UPI app (GPay, PhonePe, Paytm) to pay
                    {doctor.consultation_fee ? ` ₹${Number(doctor.consultation_fee).toLocaleString("en-IN")}` : " the consultation fee"}.
                    Share the payment screenshot with the doctor after booking.
                  </p>
                </div>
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
                  href={waLink(digits, `Hi Dr. ${doctor.profile?.full_name ?? ""}, I'd like to book a consultation via Instant Clinic.`)}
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
                FAQs about Dr. {doctor.profile?.full_name}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Common questions patients ask about consulting Dr. {doctor.profile?.full_name}
              {doctor.specialty ? ` (${doctor.specialty})` : ""} on Instant Clinic.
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

        <p className="text-center text-xs text-muted-foreground mt-6">
          Sign in or sign up as a patient to book a video consultation.
        </p>
      </div>
    </main>
  );
};

export default DoctorPublic;
