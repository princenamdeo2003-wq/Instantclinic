import Header from "@/components/site/Header";
import Hero from "@/components/site/Hero";
import Services from "@/components/site/Services";
import HowItWorks from "@/components/site/HowItWorks";
import Stats from "@/components/site/Stats";

import HealthAwareness from "@/components/site/HealthAwareness";
import ConditionsTreated from "@/components/site/ConditionsTreated";
import TrustSignals from "@/components/site/TrustSignals";
import FeaturedDoctors from "@/components/site/FeaturedDoctors";
import DoctorSearch from "@/components/site/DoctorSearch";
import FeaturedHospitals from "@/components/site/FeaturedHospitals";
import InstagramFeed from "@/components/site/InstagramFeed";
import LocalCities, { localSeoKeywords } from "@/components/site/LocalCities";
import LocalBusinessCard, { CLINIC_NAP } from "@/components/site/LocalBusinessCard";
import CTA from "@/components/site/CTA";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { applySeo } from "@/lib/seo";
import { siteNavigationSchema } from "@/lib/seoHelpers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";

const HOMEPAGE_FAQS = [
  {
    q: "What is Instant Clinic?",
    a: "Instant Clinic is an online healthcare platform that connects patients in India with verified doctors for video consultations, chat-based advice and in-clinic visits — available 24/7 with instant booking confirmations.",
  },
  {
    q: "How do I book an online doctor consultation?",
    a: "Browse verified doctors by specialty or city, pick a time slot that works for you, pay the consultation fee securely via UPI (GPay, PhonePe, Paytm), and join the video call from your browser at the booked time. No app download required.",
  },
  {
    q: "Are the doctors on Instant Clinic verified?",
    a: "Yes. Every doctor on Instant Clinic is manually verified by our team — including their medical registration number, qualifications and clinic details — before their profile goes live.",
  },
  {
    q: "How much does an online consultation cost?",
    a: "Each doctor sets their own consultation fee, displayed transparently on their profile. Most consultations on Instant Clinic range between ₹200 and ₹800.",
  },
  {
    q: "Can I get a digital prescription?",
    a: "Yes. After your consultation, the doctor can issue a digital prescription that you can download, share with a pharmacy, and access anytime in your patient dashboard.",
  },
  {
    q: "Is my health data private and secure?",
    a: "Absolutely. All consultations, messages and medical records are encrypted and accessible only to you and the treating doctor. We never share your data with third parties.",
  },
];

const Index = () => {
  const { user, roles, loading } = useAuth();
  const navigate = useNavigate();
  // Signed-in doctors open straight to their dashboard on any device.
  useEffect(() => {
    if (!loading && user && roles.includes("doctor") && !roles.includes("admin")) {
      navigate("/doctor", { replace: true });
    }
  }, [user, roles, loading, navigate]);

  useEffect(() => {
    const origin = "https://www.instantclinic.online";
    applySeo({
      title: "Online Doctor Consultation India 24/7 | Instant Clinic",
      description:
        "Consult a verified online doctor in India by video or chat, 24/7. See the fee upfront (from ₹100), pay by UPI and get a digital prescription.",
      canonical: `${origin}/`,
      keywords: [
        "online doctor consultation","online doctor","doctor online","consult doctor online",
        "book doctor appointment online","video consultation doctor India","online doctor 24/7",
        "doctor on call","digital prescription","online prescription","telemedicine India",
        "telehealth India","Instant Clinic","instantclinic","instant doctor","online clinic",
        "virtual doctor visit","chat with doctor online","ask a doctor online",
        "general physician online","online pediatrician","online dermatologist",
        "online gynecologist","online psychiatrist","online cardiologist","skin doctor online",
        "child specialist online","women health doctor online","mental health online India",
        ...localSeoKeywords,
        "doctor near me","verified doctors India",
        "MBBS doctor online","second opinion doctor online","fever cold cough doctor",
        "diabetes doctor online","BP doctor online","acne treatment online",
        "hair fall treatment online","anxiety depression doctor online","pregnancy consultation online",
      ],
      jsonLd: [
        siteNavigationSchema,
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Instant Clinic",
          url: origin,
          logo: `${origin}/logo.jpeg`,
          image: `${origin}/logo.jpeg`,
          sameAs: ["https://www.instantclinic.online"],
          description:
            "Instant Clinic connects patients with verified doctors for online video consultations, chat and in-clinic visits across India.",
          identifier: {
            "@type": "PropertyValue",
            name: "MSME Udyam Registration Number",
            value: "UDYAM-MP-40-0034929",
          },
          email: "drprince@instantclinic.online",
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            telephone: CLINIC_NAP.phone,
            email: CLINIC_NAP.email,
            availableLanguage: ["English", "Hindi"],
            areaServed: "IN",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Instant Clinic",
          url: origin,
          inLanguage: "en-IN",
          publisher: { "@type": "Organization", name: "Instant Clinic", url: origin },
          potentialAction: {
            "@type": "SearchAction",
            target: `${origin}/doctors?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "MedicalBusiness",
          name: "Instant Clinic",
          url: origin,
          image: `${origin}/logo.jpeg`,
          priceRange: "₹₹",
          medicalSpecialty: [
            "GeneralPractice",
            "Pediatric",
            "Dermatologic",
            "Cardiovascular",
            "Gynecologic",
            "Psychiatric",
          ],
          areaServed: { "@type": "Country", name: "India" },
          telephone: CLINIC_NAP.phone,
          email: CLINIC_NAP.email,
          hasMap: CLINIC_NAP.mapUrl,
          address: {
            "@type": "PostalAddress",
            streetAddress: CLINIC_NAP.street,
            addressLocality: CLINIC_NAP.city,
            addressRegion: CLINIC_NAP.region,
            addressCountry: "IN",
          },
          availableService: [
            {
              "@type": "MedicalProcedure",
              name: "Online Video Doctor Consultation",
              procedureType: "https://schema.org/TherapeuticProcedure",
              howPerformed: "Secure browser-based video consultation with a verified doctor — no app install required.",
            },
            {
              "@type": "MedicalProcedure",
              name: "Digital Prescription",
              procedureType: "https://schema.org/TherapeuticProcedure",
              howPerformed: "Doctor issues an e-prescription after the consultation, downloadable from the patient dashboard.",
            },
            {
              "@type": "MedicalProcedure",
              name: "Chat with Doctor",
              procedureType: "https://schema.org/TherapeuticProcedure",
              howPerformed: "Real-time chat with a verified doctor for follow-up questions and quick medical advice.",
            },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Online Doctor Consultation",
          provider: { "@type": "MedicalOrganization", name: "Instant Clinic", url: origin },
          areaServed: { "@type": "Country", name: "India" },
          audience: { "@type": "PeopleAudience", name: "Patients in India" },
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "INR",
            lowPrice: "199",
            highPrice: "1500",
            offerCount: "100",
            availability: "https://schema.org/InStock",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HOMEPAGE_FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
          speakable: {
            "@type": "SpeakableSpecification",
            cssSelector: ["h1", "h2", "[data-speakable]"],
          },
        },
      ],

    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <Hero />
      <DoctorSearch />
      <FeaturedDoctors />
      <FeaturedHospitals />
      <HowItWorks />
      <Services />
      <ConditionsTreated />
      <TrustSignals />

      <HealthAwareness />
      <Stats />
      <InstagramFeed />

      <section aria-labelledby="about-teaser-heading" className="py-16 lg:py-24 bg-background">
        <div className="container max-w-4xl text-center">
          <span className="text-sm font-semibold text-primary uppercase tracking-widest">Who we are</span>
          <h2 id="about-teaser-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3 mb-5">
            Healthcare, Anytime. Anywhere.
          </h2>
          <p className="text-muted-foreground leading-relaxed mb-7 max-w-2xl mx-auto">
            Instant Clinic was founded by Dr. Prince Namdeo (MBBS) to make quality healthcare accessible, affordable,
            and convenient. We connect patients with verified doctors through secure online consultations across India.
          </p>
          <a
            href="/about"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-smooth"
          >
            Learn more about us
          </a>
        </div>
      </section>

      <section id="faq" aria-labelledby="home-faq-heading" className="py-16 lg:py-24 bg-muted/30">
        <div className="container max-w-3xl">
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="w-5 h-5 text-primary" />
            <span className="text-xs uppercase tracking-widest text-primary font-semibold">FAQ</span>
          </div>
          <h2 id="home-faq-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mb-3">
            Frequently asked questions about online doctor consultations
          </h2>
          <p className="text-muted-foreground mb-8">
            Everything you need to know about booking verified doctors on Instant Clinic.
          </p>
          <Accordion type="single" collapsible className="w-full">
            {HOMEPAGE_FAQS.map((f, i) => (
              <AccordionItem key={i} value={`home-faq-${i}`}>
                <AccordionTrigger className="text-left">
                  <h3 className="text-base font-medium">{f.q}</h3>
                </AccordionTrigger>
                <AccordionContent className="text-sm text-foreground/90 leading-relaxed">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="container mx-auto max-w-3xl px-4 py-12">
        <LocalBusinessCard heading="Instant Clinic — address, contact & hours" />
      </section>

      <LocalCities id="home-cities" />
      <CTA />
      <Footer />
    </main>
  );
};

export default Index;
