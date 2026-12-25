import Header from "@/components/site/Header";
import HomeApp from "@/components/site/HomeApp";

import { localSeoKeywords } from "@/components/site/LocalCities";
import { CLINIC_NAP } from "@/components/site/LocalBusinessCard";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { applySeo } from "@/lib/seo";
import { siteNavigationSchema } from "@/lib/seoHelpers";
import { PAGE_META } from "@/lib/seoLanding";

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
          email: "instantclinic@instantclinic.online",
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
      ],

    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <HomeApp />
      <Footer />
    </main>
  );
};

export default Index;
