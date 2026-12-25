import { Activity, Brain, Pill, HeartPulse, Baby, Stethoscope } from "lucide-react";

const services = [
  { icon: Stethoscope, title: "Everyday illness", desc: "Fever, cough, cold, infections and rashes — consult a doctor by video or chat — registration details on every profile.", tint: "bg-primary/10 text-primary" },
  { icon: Pill, title: "Digital prescriptions", desc: "Get a PDF prescription after your consultation to show at any medical store.", tint: "bg-accent/15 text-accent" },
  { icon: Brain, title: "Mental health", desc: "Talk privately with registered doctors about stress, sleep and anxiety.", tint: "bg-primary-glow/15 text-primary" },
  { icon: HeartPulse, title: "Chronic care", desc: "Follow-ups for diabetes, blood pressure, thyroid and more.", tint: "bg-primary/10 text-primary" },
  { icon: Activity, title: "Report review", desc: "Share your lab reports and discuss the results with a doctor.", tint: "bg-accent/15 text-accent" },
  { icon: Baby, title: "Child health", desc: "Advice for common illnesses in children from qualified doctors.", tint: "bg-primary-glow/15 text-primary" },
];

const Services = () => {
  return (
    <section id="services" className="py-24 lg:py-32 bg-background">
      <div className="container">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">What we treat</p>
          <h2 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">
            Real care for everyday health needs.
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s, i) => (
            <article
              key={s.title}
              className="group relative p-7 rounded-2xl border border-border bg-card hover:shadow-elevated hover:-translate-y-1 transition-smooth"
            >
              <div className={`w-12 h-12 rounded-xl grid place-items-center ${s.tint} mb-5`}>
                <s.icon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-semibold mb-2">{s.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
              <div className="absolute inset-x-7 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent opacity-0 group-hover:opacity-100 transition-smooth" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Services;
