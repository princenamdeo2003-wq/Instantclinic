import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import {
  organizationSchema,
  websiteSchema,
  breadcrumbSchema,
  medicalWebPageSchema,
} from "@/lib/seoHelpers";
import { doctorPath } from "@/lib/doctorSlug";
import { PAGE_META } from "@/lib/seoLanding";
import { GEO_FAQS } from "@/lib/geoContent";

import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import PatientConsultationGuide from "@/components/site/PatientConsultationGuide";
import { PATIENT_GUIDANCE_FAQS } from "@/lib/patientGuidance";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowRight, Video, MessageSquare, FileText, Clock, ShieldCheck, Stethoscope, IndianRupee } from "lucide-react";

const SITE = "https://www.instantclinic.online";
const PAGE_URL = `${SITE}/online-consultation`;

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const STEPS = [
  {
    icon: Stethoscope,
    title: "Pick your doctor",
    body: "Browse verified doctors by specialty or city. Every profile shows the medical registration number, qualification and years of experience.",
  },
  {
    icon: Clock,
    title: "Choose a date and time",
    body: "See real availability and pick a slot that suits you. Nothing is booked until you confirm the date, time and details yourself.",
  },
  {
    icon: IndianRupee,
    title: "Pay the shown fee by UPI",
    body: "Fees are published upfront on each profile — no hidden charges. Pay securely with GPay, PhonePe or Paytm.",
  },
  {
    icon: Video,
    title: "Consult by secure in-site video",
    body: "Join your online consultation securely inside InstantClinic from any browser — no app download needed. Follow-up chat with the same doctor is included.",
  },
  {
    icon: FileText,
    title: "Get your digital prescription",
    body: "If the doctor issues a prescription after assessing you, access the digital prescription as a PDF from your patient dashboard.",
  },
];

const SPECIALTIES = [
  "General Physician",
  "Dermatologist",
  "Pediatrician",
  "Gynecologist",
  "Psychiatrist",
  "Cardiologist",
  "Orthopedic",
  "Neurologist",
];

const faqs = [
  ...GEO_FAQS,
  {
    q: "How to consult a doctor online?",
    a: "On InstantClinic: choose a verified doctor, pick an available date and time, pay the fee shown on the profile by UPI, and join the secure in-site video consultation from your browser. You receive a digital prescription as a PDF after the consultation.",
  },
  {
    q: "How does an online doctor consultation work?",
    a: "An online consultation is a real appointment with a registered doctor held over video call or chat instead of in a clinic. The doctor takes your history, discusses symptoms, and — where appropriate — issues a digital prescription and follow-up advice.",
  },
  {
    q: "Can I consult a doctor online for free?",
    a: "Each doctor sets their own fee, shown upfront on their profile. Browsing doctors, reading profiles and comparing fees is free; an appointment requires payment of the displayed consultation fee.",
  },
  {
    q: "Is an online doctor consultation legal and valid in India?",
    a: "Yes. Online consultations follow the Telemedicine Practice Guidelines 2020 issued under the Indian Medical Council framework. Registered medical practitioners can consult remotely and issue valid digital prescriptions within those guidelines.",
  },
  {
    q: "What problems can be treated in an online consultation?",
    a: "Fever, cough and cold, skin and hair problems, acidity, diabetes and blood pressure reviews, mental health support, women's health, child health advice and prescription refills. Emergencies and conditions needing physical examination are referred to in-person care.",
  },
  {
    q: "Do I need to download an app for online consultation?",
    a: "No. InstantClinic works in your browser — book, pay, consult by secure in-site video and download your prescription without installing anything.",
  },
  {
    q: "Can I consult a specialist like a dermatologist or gynecologist online?",
    a: "Yes. You can consult a dermatologist, gynecologist, pediatrician, psychiatrist, cardiologist and other specialists online. Choose the specialty, see verified doctors and book a slot directly.",
  },
  {
    q: "Can I also book an offline clinic appointment?",
    a: "Yes. If you prefer an in-person visit, book an offline appointment at a listed clinic and track your live token number so you arrive just in time for your turn.",
  },
  ...PATIENT_GUIDANCE_FAQS,
];

const OnlineConsultation = () => {
  const [doctors, setDoctors] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.functions.invoke("public-doctors", { body: { limit: 200 } });
      setDoctors((data as any)?.doctors ?? []);
    })();
  }, []);

  const featured = useMemo(() => doctors.slice(0, 6), [doctors]);

  useEffect(() => {
    applySeo({
      title: PAGE_META.onlineConsultation.title,
      description: PAGE_META.onlineConsultation.description,
      canonical: PAGE_URL,
      image: `${SITE}/og-image.jpg`,
      imageWidth: 1200,
      imageHeight: 630,
      type: "website",
      keywords: [
        "online doctor consultation",
        "online consultation",
        "online doctor consultation India",
        "consult doctor online",
        "online doctor",
        "free online doctor consultation",
        "video consultation doctor",
        "online doctor appointment",
        "how to consult a doctor online",
        "online medical consultation",
        "talk to a doctor online",
        "doctor consultation app",
        "online physician consultation",
        "InstantClinic",
        "digital prescription India",
      ],
      jsonLd: [
        organizationSchema,
        websiteSchema,
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Online Consultation", url: "/online-consultation" },
        ]),
        medicalWebPageSchema({
          name: "Online doctor consultation in India",
          url: PAGE_URL,
          description:
            "How to consult a verified doctor online in India — video consultation, digital prescription and follow-up care through InstantClinic.",
        }),
        {
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Online doctor consultation",
          name: "InstantClinic online doctor consultation",
          url: PAGE_URL,
          provider: { "@id": `${SITE}/#organization` },
          areaServed: { "@type": "Country", name: "India" },
          availableChannel: {
            "@type": "ServiceChannel",
            serviceUrl: `${SITE}/doctors`,
            availableLanguage: ["English", "Hindi"],
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "How to consult a doctor online in India",
          description: "Book and attend an online doctor consultation on InstantClinic in five steps.",
          step: STEPS.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.title,
            text: s.body,
          })),
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
      extraMeta: {
        "geo.region": "IN",
        "geo.placename": "India",
        language: "en-IN",
        author: "InstantClinic",
        publisher: "InstantClinic",
      },
    });
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gradient-soft py-12 lg:py-20">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">Online Consultation</span>
          </nav>

          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight">
            Online doctor consultation in India — browse doctors and available appointment slots
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl text-lg">
            Compare verified doctors, consultation fees and available appointment times in India.
            Prepare your symptoms and medical records, then consult by secure in-site video.
            Your doctor will advise whether online care is suitable and whether you need a prescription or an in-person visit.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/doctors">
              <Button size="xl" variant="hero">
                <Video className="w-5 h-5" /> Start an online consultation <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/book-offline">
              <Button size="xl" variant="outline">Book an in-clinic visit</Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Registration number shown for every doctor</span>
            <span className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-primary" /> Follow-up chat included</span>
            <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Appointments based on doctor availability</span>
          </div>

          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold tracking-tight">How to consult a doctor online — step by step</h2>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {STEPS.map((s) => (
                <Card key={s.title} className="p-5">
                  <s.icon className="w-5 h-5 text-primary" aria-hidden="true" />
                  <h3 className="font-semibold mt-3">{s.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2">{s.body}</p>
                </Card>
              ))}
            </div>
          </section>

          {featured.length > 0 && (
            <section className="mt-14">
              <h2 className="font-display text-2xl font-semibold tracking-tight">Explore verified doctors for online consultation</h2>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featured.map((d) => (
                  <Link key={d.id} to={doctorPath(d.id, d.full_name)} className="block">
                    <Card className="p-5 h-full hover:shadow-elegant transition-shadow">
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12 ring-2 ring-border">
                          {d.photo_url && (
                            <AvatarImage src={d.photo_url} alt={`${drName(d.full_name)}, ${d.specialty ?? "doctor"} available for online consultation on InstantClinic`} className="object-cover" />
                          )}
                          <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                            <Stethoscope className="w-5 h-5" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate">{drName(d.full_name)}</h3>
                          {d.specialty && (
                            <Badge variant="secondary" className="mt-1 text-xs font-normal">{d.specialty}</Badge>
                          )}
                          {typeof d.consultation_fee === "number" && (
                            <p className="text-xs text-muted-foreground mt-1">₹{d.consultation_fee} per consultation</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
              <Link to="/doctors" className="inline-block mt-5">
                <Button variant="outline">See all verified doctors <ArrowRight className="w-4 h-4 ml-2" /></Button>
              </Link>
            </section>
          )}

          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Online consultation by specialty</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SPECIALTIES.map((s) => (
                <Link key={s} to={`/doctors/specialty/${slugify(s)}`} className="block">
                  <Card className="p-4 hover:shadow-elegant transition-shadow">
                    <p className="font-medium">Online {s} consultation</p>
                    <p className="text-xs text-muted-foreground mt-1">Book a video consult today</p>
                  </Card>
                </Link>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Prefer someone close by? See <Link to="/doctors/near-me" className="underline underline-offset-4">the best doctors near you</Link> or learn more about <Link to="/telemedicine" className="underline underline-offset-4">telemedicine in India</Link>.
            </p>
          </section>

          <section className="mt-14">
            <PatientConsultationGuide />
          </section>

          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Online consultation questions, answered</h2>
            <div className="mt-4 space-y-4">
              {faqs.map((f) => (
                <Card key={f.q} className="p-5">
                  <h3 className="font-semibold">{f.q}</h3>
                  <p className="text-muted-foreground mt-2 text-sm">{f.a}</p>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default OnlineConsultation;
