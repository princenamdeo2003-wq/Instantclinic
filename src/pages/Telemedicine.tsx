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

import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import PatientConsultationGuide from "@/components/site/PatientConsultationGuide";
import { PATIENT_GUIDANCE_FAQS } from "@/lib/patientGuidance";
import LocalCities, { localSeoKeywords } from "@/components/site/LocalCities";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowRight, Video, MessageSquare, FileText, Clock, ShieldCheck, Stethoscope } from "lucide-react";

const SITE = "https://www.instantclinic.online";
const PAGE_URL = `${SITE}/telemedicine`;

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const STEPS = [
  {
    icon: Stethoscope,
    title: "Choose a doctor",
    body: "Every doctor profile shows the medical registration number, qualification and clinic details the doctor provided. Where we have checked the registration, a verified badge is shown on the profile.",
  },
  {
    icon: Clock,
    title: "Pick a slot, pay by UPI",
    body: "Fees are shown upfront on each profile. Pay securely with GPay, PhonePe or Paytm and get instant booking confirmation.",
  },
  {
    icon: Video,
    title: "Consult by video or chat",
    body: "Join securely inside InstantClinic from your browser — no app download. Follow-up messaging with the same doctor is included.",
  },
  {
    icon: FileText,
    title: "Get a digital prescription",
    body: "Download or share your prescription as a PDF right after the consultation, and access it anytime from your dashboard.",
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
  {
    q: "How do I consult an online doctor in India?",
    a: "Open the list of doctors, choose a doctor and time slot, pay the fee shown by UPI, then join the secure in-site video consultation from your browser. You receive a PDF prescription afterwards.",
  },
  {
    q: "When can I book an online consultation?",
    a: "Availability depends on each doctor. Check the doctor’s profile for currently listed appointment slots before booking.",
  },
  {
    q: "Can I find an online doctor in my city?",
    a: "Yes. Doctor availability varies by city and specialty. Use the directory to see profiles and locations currently listed on the platform.",
  },
  {
    q: "Which languages can I consult in?",
    a: "Consultations are available in English and Hindi.",
  },
  {
    q: "What is telemedicine?",
    a: "Telemedicine is medical consultation delivered remotely — by video call, phone or chat — instead of an in-person clinic visit. On InstantClinic you consult a verified Indian doctor online and receive a digital prescription without leaving home.",
  },
  {
    q: "Is telemedicine legal in India?",
    a: "Yes. Telemedicine consultations follow the Telemedicine Practice Guidelines issued in 2020 under the Indian Medical Council framework. Registered medical practitioners may consult patients remotely and issue prescriptions within those guidelines.",
  },
  {
    q: "Which telemedicine platform should I use in India?",
    a: "Look for doctor registration numbers and a verified badge where registration is checked, transparent fees, digital prescriptions and follow-up support. InstantClinic shows the registration number and experience of every doctor, publishes the fee before you pay, and includes follow-up chat.",
  },
  {
    q: "What can a telemedicine doctor treat?",
    a: "Common conditions such as fever, cough and cold, skin problems, acidity, diabetes and blood pressure reviews, mental health support, women's health and paediatric advice. Emergencies and conditions needing physical examination are referred to in-person care.",
  },
  {
    q: "How much does an online telemedicine consultation cost?",
    a: "Each doctor sets their own fee, shown on their profile. Fees on InstantClinic start from ₹100, and you see the exact amount before you pay.",
  },
  {
    q: "Can I book an in-clinic visit instead?",
    a: "Yes. You can book an offline appointment at a listed clinic and track your live token number so you know when your turn is coming.",
  },
  ...PATIENT_GUIDANCE_FAQS,
];

const Telemedicine = () => {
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
      title: "Online Doctor India: Online Consultation from ₹100 | InstantClinic",
      description:
        "Find an online doctor in India for video or chat consultations. Compare profiles, registration details and fees, prepare your symptoms and learn what to ask your doctor.",
      canonical: PAGE_URL,
      image: `${SITE}/og-image.jpg`,
      imageWidth: 1200,
      imageHeight: 630,
      type: "website",
      keywords: [
        "online doctor india",
        "online consultation india",
        "online doctor consultation india",
        "online doctor near me",
        ...localSeoKeywords,
        "telemedicine",
        "telemedicine India",
        "telemedicine platform",
        "telemedicine app India",
        "online telemedicine consultation",
        "telehealth India",
        "virtual doctor consultation",
        "online doctor consultation India",
        "consult doctor online",
        "best telemedicine platform India",
        "doctor near me",
        "best doctor online",
        "InstantClinic telemedicine",
        "digital prescription India",
        "video consultation doctor",
      ],
      jsonLd: [
        organizationSchema,
        websiteSchema,
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Telemedicine", url: "/telemedicine" },
        ]),
        medicalWebPageSchema({
          name: "Telemedicine in India — online doctor consultation",
          url: PAGE_URL,
          description:
            "How telemedicine works in India and how to consult a doctor online through InstantClinic.",
        }),
        {
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Telemedicine",
          name: "InstantClinic telemedicine consultation",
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
          name: "How to consult a doctor online through telemedicine",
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
      <main className="min-h-screen bg-gradient-soft pt-32 pb-12 lg:pb-20">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">Telemedicine</span>
          </nav>

          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight">
            Online doctor India: telemedicine and online consultation with doctors — registration details on profiles
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl text-lg">
            Need an online doctor in India? InstantClinic is a telemedicine platform built for Indian patients. Talk to a verified
            doctor by video or chat at an available appointment time. Compare fees before booking,
            prepare your symptoms and questions, and discuss whether a prescription or in-person examination is appropriate.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/doctors">
              <Button size="xl" variant="hero">
                <Video className="w-5 h-5" /> Consult a doctor now <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/book-offline">
              <Button size="xl" variant="outline">Book an in-clinic visit</Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Registration number shown for every doctor</span>
            <span className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-primary" /> Follow-up chat included</span>
            <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Doctor-listed appointment slots</span>
          </div>

          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold tracking-tight">How telemedicine works on InstantClinic</h2>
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
              <h2 className="font-display text-2xl font-semibold tracking-tight">Explore doctors for telemedicine</h2>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featured.map((d) => (
                  <Link key={d.id} to={doctorPath(d.id, d.full_name)} className="block">
                    <Card className="p-5 h-full hover:shadow-elegant transition-shadow">
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12 ring-2 ring-border">
                          {d.photo_url && (
                            <AvatarImage src={d.photo_url} alt={`${drName(d.full_name)}, ${d.specialty ?? "doctor"} on InstantClinic`} className="object-cover" />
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
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
              <Link to="/doctors" className="inline-block mt-5">
                <Button variant="outline">See all doctors <ArrowRight className="w-4 h-4 ml-2" /></Button>
              </Link>
            </section>
          )}

          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Telemedicine by specialty</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SPECIALTIES.map((s) => (
                <Link key={s} to={`/doctors/specialty/${slugify(s)}`} className="block">
                  <Card className="p-4 hover:shadow-elegant transition-shadow">
                    <p className="font-medium">Online {s}</p>
                    <p className="text-xs text-muted-foreground mt-1">Video consultation today</p>
                  </Card>
                </Link>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Prefer someone close by? See <Link to="/doctors/near-me" className="underline underline-offset-4">the best doctors near you</Link>.
            </p>
          </section>

          <div className="-mx-4 mt-6">
            <LocalCities id="telemedicine-cities" />
          </div>

          <section className="mt-6">
            <PatientConsultationGuide />
          </section>

          <section className="mt-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Online doctor India: FAQs on online consultation</h2>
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

export default Telemedicine;
