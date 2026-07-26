import { Link } from "react-router-dom";
import { BadgeCheck, Quote, Stethoscope, ShieldCheck, ArrowRight } from "lucide-react";

const CREDENTIALS = [
  { icon: Stethoscope, label: "MBBS, practising physician" },
  { icon: BadgeCheck, label: "Verifies every doctor on the platform" },
  { icon: ShieldCheck, label: "Sets our clinical & privacy standards" },
];

const Founder = () => (
  <section aria-labelledby="founder-heading" className="py-16 lg:py-24 bg-background">
    <div className="container">
      <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-16 items-center">
        <div className="relative">
          <div className="rounded-3xl border border-border bg-gradient-soft p-8 lg:p-10 shadow-soft">
            <div className="w-20 h-20 rounded-2xl bg-primary text-primary-foreground grid place-items-center font-display text-3xl font-semibold">
              PN
            </div>
            <div className="mt-6">
              <div className="font-display text-2xl font-semibold">Dr. Prince Namdeo</div>
              <div className="text-primary font-medium mt-1">Founder &amp; Medical Lead, Instant Clinic</div>
            </div>
            <ul className="mt-7 space-y-3">
              {CREDENTIALS.map((c) => (
                <li key={c.label} className="flex items-start gap-3">
                  <c.icon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground/90 leading-relaxed">{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <span className="text-sm font-semibold text-primary uppercase tracking-widest">Who we are</span>
          <h2 id="founder-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3 mb-6">
            Healthcare, Anytime. Anywhere.
          </h2>

          <blockquote className="relative pl-10 text-lg lg:text-xl text-foreground/90 leading-relaxed">
            <Quote className="w-7 h-7 text-primary/40 absolute left-0 top-1" aria-hidden="true" />
            No patient should wait days — or travel hours — for a simple medical answer. Instant Clinic exists so
            anyone in India can reach a verified doctor in minutes, at a price that never becomes a reason to skip
            care.
          </blockquote>

          <p className="mt-6 text-muted-foreground leading-relaxed max-w-xl">
            Instant Clinic was founded by Dr. Prince Namdeo (MBBS) to make quality healthcare accessible, affordable
            and convenient. Every doctor on the platform is manually verified, and consultations, prescriptions and
            records stay private between you and your doctor.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/about"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-smooth"
            >
              Learn more about us
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border font-medium hover:bg-secondary transition-smooth"
            >
              Browse verified doctors
            </Link>
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default Founder;
