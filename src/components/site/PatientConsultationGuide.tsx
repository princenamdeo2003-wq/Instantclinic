import { Link } from "react-router-dom";
import { ClipboardList, FileText, MessageSquare, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const tips = [
  { icon: ClipboardList, title: "Describe what has changed", text: "Note your symptoms, when they began and what you want to discuss. Include current medicines and allergies." },
  { icon: FileText, title: "Keep your records ready", text: "Have relevant test reports and previous prescriptions ready to share during your appointment." },
  { icon: MessageSquare, title: "Ask about the next step", text: "Ask what to monitor, whether you need an examination or tests, and when to follow up. Clarify any prescription with your doctor." },
];

export default function PatientConsultationGuide() {
  return (
    <section aria-labelledby="patient-guide-heading" className="py-12 lg:py-16 border-y border-border bg-background">
      <div className="container max-w-5xl">
        <p className="text-sm font-semibold text-primary mb-3">For patients in India</p>
        <h2 id="patient-guide-heading" className="font-display text-2xl lg:text-3xl font-semibold">Prepare for your online doctor consultation</h2>
        <p className="mt-3 text-muted-foreground max-w-2xl">Choose a doctor whose specialty fits your needs. Compare the fee and available slots on their profile before booking.</p>
        <div className="grid gap-8 sm:grid-cols-3 mt-8">
          {tips.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="font-semibold mt-3">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground mt-2">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link to="/doctor-directory">Compare doctors <ArrowRight className="h-4 w-4" /></Link></Button>
          <Button asChild variant="outline"><Link to="/patient/symptoms">Prepare questions with AI <MessageSquare className="h-4 w-4" /></Link></Button>
        </div>
        <p className="text-sm text-muted-foreground mt-4">AI is not a diagnosis or a substitute for a doctor. Medical emergencies need immediate in-person care.</p>
      </div>
    </section>
  );
}