import Header from "@/components/site/Header";
import Hero from "@/components/site/Hero";
import Services from "@/components/site/Services";
import HowItWorks from "@/components/site/HowItWorks";
import Stats from "@/components/site/Stats";
import Pricing from "@/components/site/Pricing";
import HealthAwareness from "@/components/site/HealthAwareness";
import FeaturedDoctors from "@/components/site/FeaturedDoctors";
import Testimonials from "@/components/site/Testimonials";
import CTA from "@/components/site/CTA";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";

const Index = () => {
  useEffect(() => {
    document.title = "Instant Clinic — See a doctor online in minutes";
    const meta = document.querySelector('meta[name="description"]') || document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute(
      "content",
      "Instant Clinic is 24/7 telemedicine — connect with licensed doctors for urgent care, prescriptions, mental health and chronic care from your phone."
    );
    if (!meta.parentNode) document.head.appendChild(meta);
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <Hero />
        <Services />
        <FeaturedDoctors />
      <HowItWorks />
      <Stats />
      <Pricing />
      <HealthAwareness />
      <Testimonials />
      <CTA />
      <Footer />
    </main>
  );
};

export default Index;
