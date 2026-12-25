import { BadgeCheck, FileCheck2, Lock, ShieldCheck } from "lucide-react";

const POINTS = [
  {
    icon: BadgeCheck,
    title: "Registration details on every profile",
    body: "Each doctor profile shows the medical registration number, qualification and years of experience the doctor provided. Where we have checked the registration, a verified badge is shown on the profile — look for the badge before you book.",
  },
  {
    icon: ShieldCheck,
    title: "MSME registered business",
    body: "InstantClinic is a registered Indian business — MSME Udyam Registration Number UDYAM-MP-40-0034929 — founded by Dr. Prince Namdeo (MBBS).",
  },
  {
    icon: FileCheck2,
    title: "Real prescriptions you can keep",
    body: "After the consultation the doctor issues a digital prescription as a PDF you can download, share with a pharmacy and access anytime from your dashboard.",
  },
  {
    icon: Lock,
    title: "Privacy information",
    body: "We handle health information according to our published privacy policy. Review how information is collected, used, stored and shared, and contact us with privacy questions.",
  },
];

const TrustSignals = () => (
  <section aria-labelledby="trust-heading" className="py-16 lg:py-24 bg-muted/30">
    <div className="container">
      <div className="max-w-2xl mb-10">
        <span className="text-sm font-semibold text-primary uppercase tracking-widest">Why patients trust us</span>
        <h2 id="trust-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3">
          Doctors with registration details, transparent fees, private care
        </h2>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-6">
            <Icon className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="font-semibold mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default TrustSignals;
