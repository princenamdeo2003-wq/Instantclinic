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
import PatientConsultationGuide from "@/components/site/PatientConsultationGuide";
import { PATIENT_GUIDANCE_FAQS } from "@/lib/patientGuidance";
import { PAGE_META } from "@/lib/seoLanding";
import { Link } from "react-router-dom";

const HOMEPAGE_FAQS = [
  {
    q: "What is InstantClinic?",
    a: "InstantClinic is an online healthcare platform that connects patients in India with verified doctors for online video consultations, chat-based follow-ups and in-clinic appointments according to each doctor’s listed availability.",
  },
  {
    q: "How do I book an online doctor consultation?",
    a: "Browse verified doctors by specialty or city, pick a time slot that works for you, pay the consultation fee securely via UPI (GPay, PhonePe, Paytm), and join the video call from your browser at the booked time. No app download required.",
  },
  {
    q: "Are the doctors on InstantClinic verified?",
    a: "Yes. Every doctor on InstantClinic is manually verified by our team — including their medical registration number, qualifications and clinic details — before their profile goes live.",
  },
  {
    q: "How much does an online consultation cost?",
    a: "Each doctor sets their own consultation fee. Compare the exact fee on the doctor's profile before choosing an appointment.",
  },
  {
    q: "Can I get a digital prescription?",
    a: "Yes. After your consultation, the doctor can issue a digital prescription that you can download, share with a pharmacy, and access anytime in your patient dashboard.",
  },
  {
    q: "Is my health data private and secure?",
    a: "Use your patient account to manage consultations, messages and records. Read our privacy policy for details about how information is handled, and share only the information needed for your care.",
  },
  ...PATIENT_GUIDANCE_FAQS,
  {
    q: "How can I find a doctor near me on InstantClinic?",
    a: "Choose a city below to see approved doctors whose saved practice addresses name that city. Check the doctor's profile for their exact address, fees and appointment options; an online consultation does not require a nearby clinic.",
  },
  {
    q: "Where is InstantClinic near me?",
    a: `InstantClinic's confirmed contact address is ${CLINIC_NAP.street}, ${CLINIC_NAP.city}, ${CLINIC_NAP.region}, ${CLINIC_NAP.country}. Use the contact card's Google Maps link to view the supplied location. Other city blocks show doctors' practice cities, not InstantClinic branches; confirm in-person arrangements before travelling.`,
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
      title: PAGE_META.home.title,
      description: PAGE_META.home.description,
      canonical: `${origin}/`,
      keywords: [
        "online doctor consultation","online doctor","doctor online","consult doctor online",
        "book doctor appointment online","video consultation doctor India",
        "doctor on call","digital prescription","online prescription","telemedicine India",
        "telehealth India","InstantClinic","instantclinic","instant doctor","online clinic",
        "virtual doctor visit","chat with doctor online","ask a doctor online",
        "general physician online","online pediatrician","online dermatologist",
        "online gynecologist","online psychiatrist","online cardiologist","skin doctor online",
        "child specialist online","women health doctor online","mental health online India",
        ...localSeoKeywords,
        "doctor near me","instant clinic near me","verified doctors India",
        "MBBS doctor online","second opinion doctor online","fever cold cough doctor",
        "diabetes doctor online","BP doctor online","acne treatment online",
        "hair fall treatment online","anxiety depression doctor online","pregnancy consultation online",
      ],
      jsonLd: [
        siteNavigationSchema,
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "InstantClinic",
          url: origin,
          logo: `${origin}/logo.jpeg`,
          image: `${origin}/logo.jpeg`,
          sameAs: ["https://www.instantclinic.online"],
          description:
            "InstantClinic connects patients with verified doctors for online video consultations, chat and in-clinic visits across India.",
          identifier: {
            "@type": "PropertyValue",
            name: "MSME Udyam Registration Number",
            value: "UDYAM-MP-40-0034929",
          },
          email: "drprince@instantclinic.online",
          founder: { "@type": "Person", name: "Dr Prince Namdeo" },
          areaServed: "IN",
          knowsLanguage: ["hi", "en"],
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
          name: "InstantClinic",
          url: origin,
          inLanguage: ["hi-IN", "en-IN"],
          publisher: { "@type": "Organization", name: "InstantClinic", url: origin },
          potentialAction: {
            "@type": "SearchAction",
            target: `${origin}/doctors?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Online Doctor Consultation",
          provider: { "@type": "Organization", name: "InstantClinic", url: origin },
          areaServed: { "@type": "Country", name: "India" },
          audience: { "@type": "PeopleAudience", name: "Patients in India" },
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
      <LocalCities id="home-cities" cityBlocks />
      <section aria-label="Bhopal aur diabetes/thyroid ke doctors" className="container max-w-3xl pb-12 text-center">
        <p className="text-muted-foreground leading-relaxed">
          Madhya Pradesh se hain?{" "}
          <Link to="/doctors/in/bhopal" className="font-medium text-primary underline underline-offset-4">Bhopal mein online doctor</Link>{" "}
          dekhiye. Sugar, thyroid ya hormone ki problem ke liye{" "}
          <Link to="/doctors/specialty/endocrinology" className="font-medium text-primary underline underline-offset-4">Diabetes/thyroid specialist</Link>{" "}
          se consultation book kar sakte hain.
        </p>
      </section>
      <FeaturedHospitals />
      <HowItWorks />
      <PatientConsultationGuide />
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
            InstantClinic was founded by Dr. Prince Namdeo (MBBS) to make quality healthcare accessible, affordable,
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
            Everything you need to know about booking verified doctors on InstantClinic.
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

      <section aria-labelledby="clinic-near-me-heading" className="container mx-auto max-w-3xl px-4 py-12">
        <h2 id="clinic-near-me-heading" className="font-display text-2xl font-semibold mb-3">Looking for InstantClinic near me?</h2>
        <p className="text-muted-foreground mb-6">Our confirmed contact address is in {CLINIC_NAP.city}. View the supplied location on Google Maps below and contact us to confirm in-person arrangements before travelling; online consultation times depend on your chosen doctor's slots.</p>
        <LocalBusinessCard heading="InstantClinic — Bhopal address, contact & hours" />
      </section>

      <CTA />
      <Footer />
    </main>
  );
};

export default Index;
