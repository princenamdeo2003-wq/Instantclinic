import { Link } from "react-router-dom";
import { Baby, Brain, HeartPulse, Sparkles, Stethoscope, Venus } from "lucide-react";

const GROUPS = [
  {
    icon: Stethoscope,
    title: "Fever, cold & everyday illness",
    specialty: "General Physician",
    items: ["Fever, cough & cold", "Throat infection", "Stomach pain, acidity & loose motion", "Body ache & weakness"],
  },
  {
    icon: Sparkles,
    title: "Skin & hair problems",
    specialty: "Dermatologist",
    items: ["Acne & pimples", "Hair fall & dandruff", "Fungal infection & rashes", "Pigmentation & dark spots"],
  },
  {
    icon: Brain,
    title: "Mental health & sleep",
    specialty: "Psychiatrist",
    items: ["Anxiety & panic attacks", "Depression & low mood", "Insomnia & sleep problems", "Stress & burnout"],
  },
  {
    icon: HeartPulse,
    title: "Diabetes, BP & long-term care",
    specialty: "General Physician",
    items: ["Blood pressure review", "Diabetes follow-up", "Thyroid & cholesterol reports", "Medicine refills"],
  },
  {
    icon: Baby,
    title: "Child health",
    specialty: "Pediatrician",
    items: ["Infant feeding & growth", "Child fever & cough", "Vaccination guidance", "Allergy & skin rash in kids"],
  },
  {
    icon: Venus,
    title: "Women's health",
    specialty: "Gynecologist",
    items: ["Irregular periods & PCOS", "Pregnancy queries", "Contraception advice", "White discharge & infections"],
  },
];

const ConditionsTreated = () => (
  <section aria-labelledby="conditions-heading" className="py-16 lg:py-24 bg-background">
    <div className="container">
      <div className="max-w-2xl mb-10">
        <span className="text-sm font-semibold text-primary uppercase tracking-widest">What we treat</span>
        <h2 id="conditions-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3 mb-4">
          Conditions you can consult a doctor online for
        </h2>
        <p className="text-muted-foreground leading-relaxed">
          From a sudden fever to long-term diabetes care, doctors on InstantClinic — with registration details on their profiles — advise on most common
          health problems over video or chat, and refer you for an in-clinic visit when an examination is needed.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map(({ icon: Icon, title, specialty, items }) => (
          <article key={title} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <Icon className="h-6 w-6 text-primary mb-4" aria-hidden="true" />
            <h3 className="font-display text-xl font-semibold mb-3">{title}</h3>
            <ul className="space-y-1.5 text-sm text-muted-foreground mb-5">
              {items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <Link
              to={`/doctors/specialty/${specialty.toLowerCase().replace(/\s+/g, "-")}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              Consult a {specialty.toLowerCase()} →
            </Link>
          </article>
        ))}
      </div>

      <p className="text-xs text-muted-foreground mt-8 max-w-3xl">
        Online consultations are not a substitute for emergency care. For chest pain, breathlessness, severe bleeding
        or accidents, visit the nearest hospital immediately.
      </p>
    </div>
  </section>
);

export default ConditionsTreated;
