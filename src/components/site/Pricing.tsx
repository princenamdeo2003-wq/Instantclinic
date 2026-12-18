import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Doctor consultation",
    price: "As listed",
    cadence: "by doctor",
    desc: "Compare the fee shown on each doctor profile before booking.",
    features: ["Doctor-set consultation fees", "Available appointment slots", "No platform subscription for patients"],
    variant: "soft" as const,
    highlighted: false,
  },
  {
    name: "Browse doctors",
    price: "Free",
    cadence: "to browse",
    desc: "Explore doctor profiles before choosing an appointment.",
    features: ["Compare specialties", "Review listed consultation fees", "Check available slots"],
    variant: "hero" as const,
    highlighted: true,
  },
  {
    name: "Book an appointment",
    price: "Per visit",
    cadence: "fee shown upfront",
    desc: "Choose an appointment offered by the doctor.",
    features: ["Online or in-clinic options where offered", "Doctor-issued prescription where appropriate", "Appointment details before confirmation"],
    variant: "soft" as const,
    highlighted: false,
  },
];

const Pricing = () => (
  <section id="pricing" className="py-24 lg:py-32 bg-background">
    <div className="container">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">Pricing</p>
        <h2 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">
          Care that fits your life — and your wallet.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`relative p-8 rounded-3xl border transition-smooth ${
              p.highlighted
                ? "bg-gradient-hero text-primary-foreground border-transparent shadow-elevated lg:scale-105"
                : "bg-card border-border hover:shadow-soft"
            }`}
          >
            {p.highlighted && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground text-xs font-semibold px-3 py-1 rounded-full">
                Most popular
              </span>
            )}
            <h3 className="font-display text-2xl font-semibold">{p.name}</h3>
            <p className={`text-sm mt-1 ${p.highlighted ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
              {p.desc}
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-5xl font-semibold">{p.price}</span>
              <span className={p.highlighted ? "text-primary-foreground/90" : "text-muted-foreground"}>{p.cadence}</span>
            </div>

            <ul className="mt-7 space-y-3">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <Check className={`w-5 h-5 shrink-0 ${p.highlighted ? "text-primary-glow" : "text-primary"}`} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Button variant={p.highlighted ? "accent" : "soft"} className="w-full rounded-full mt-8" size="lg">
              Get started
            </Button>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default Pricing;
