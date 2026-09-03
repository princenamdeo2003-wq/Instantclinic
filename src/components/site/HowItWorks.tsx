import { Calendar, Video, FileCheck } from "lucide-react";

const steps = [
  { icon: Calendar, n: "01", title: "Book in 60 seconds", desc: "Tell us what's going on. Pick a time or get seen now." },
  { icon: Video, n: "02", title: "Meet your doctor", desc: "Secure video visit from anywhere — no app required." },
  { icon: FileCheck, n: "03", title: "Get treated", desc: "Receive your plan, prescription, and follow-up care." },
];

const HowItWorks = () => {
  return (
    <section id="how" className="py-24 lg:py-32 bg-gradient-soft">
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-end mb-14">
          <div className="lg:col-span-2">
            <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">How it works</p>
            <h2 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">
              Three simple steps to feeling better.
            </h2>
          </div>
          <p className="text-muted-foreground">
            Most visits cost less than a copay. We accept major insurance and offer transparent self-pay pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {steps.map((s, i) => (
            <div key={s.n} className="relative p-8 rounded-2xl bg-card border border-border shadow-soft">
              <div className="flex items-start justify-between mb-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-hero text-primary-foreground grid place-items-center shadow-soft">
                  <s.icon className="w-6 h-6" />
                </div>
                <span className="font-display text-5xl font-semibold text-primary/70">{s.n}</span>
              </div>
              <h3 className="font-display text-2xl font-semibold mb-2">{s.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
