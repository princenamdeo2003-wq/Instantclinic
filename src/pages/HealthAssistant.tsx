import { useEffect } from "react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import SymptomAssistant from "@/components/patient/SymptomAssistant";
import { applySeo } from "@/lib/seo";
export default function HealthAssistant() {
  useEffect(() => { applySeo({ title: "AI Health Assistant in Hindi & English — Instant Clinic", description: "Organize your symptoms and prepare questions for your doctor with Instant Clinic's bilingual AI health assistant. Not a diagnosis or emergency service.", canonical: "https://www.instantclinic.online/health-assistant", robots: "noindex, follow" }); }, []);
  return <><Header /><main className="container pt-28 pb-16"><h1 className="text-sm font-semibold uppercase tracking-widest text-primary mb-5">AI Health Assistant</h1><SymptomAssistant /></main><Footer /></>;
}
