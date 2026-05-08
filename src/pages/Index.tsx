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
import { applySeo } from "@/lib/seo";

const Index = () => {
  useEffect(() => {
    applySeo({
      title: "Instant Clinic — Online doctor consultation 24/7 in India",
      description:
        "Instant Clinic connects patients with verified doctors via video, chat or in-clinic visit. Book appointments, get prescriptions and quick medical advice 24/7.",
      canonical: `${window.location.origin}/`,
    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <Hero />
      <HowItWorks />
      <Services />
      <FeaturedDoctors />
      <Testimonials />
      <Pricing />
      <HealthAwareness />
      <Stats />
      <CTA />
      <Footer />
    </main>
  );
};

export default Index;
