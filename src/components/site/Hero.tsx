import { Button } from "@/components/ui/button";
import { ArrowRight, Video, Shield, Clock } from "lucide-react";
import heroDoctor from "@/assets/hero-doctor.jpg";
import QuickConsultDialog from "@/components/site/QuickConsultDialog";

const Hero = () => {
  return (
    <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden bg-gradient-soft">
      {/* decorative blobs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-primary-glow/20 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -right-20 w-[420px] h-[420px] rounded-full bg-accent/15 blur-3xl" />

      <div className="container relative grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="animate-fade-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-background/80 backdrop-blur border border-border shadow-soft mb-6">
            <span className="relative flex w-2 h-2">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-primary-glow" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            <span className="text-xs font-medium text-foreground">Doctors online now · Avg. wait 4 min</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.02] tracking-tight">
            See a doctor in <span className="italic text-primary">minutes</span>, not weeks.
          </h1>

          <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
            Instant Clinic connects you to licensed physicians 24/7 for urgent care, prescriptions,
            mental health and follow-ups — all from your phone.
          </p>

          <div className="mt-9 flex flex-wrap gap-3 items-center">
            <QuickConsultDialog
              trigger={
                <Button variant="hero" size="xl" className="animate-pulse-ring shadow-elevated" aria-label="Start a quick consult">
                  <Video className="w-5 h-5" /> Consult now <ArrowRight className="w-5 h-5" />
                </Button>
              }
            />
            <a href="/auth?role=patient">
              <Button variant="soft" size="lg">
                Sign up as patient
              </Button>
            </a>
            <a href="/auth?role=doctor">
              <Button variant="accent" size="lg">
                Join as doctor
              </Button>
            </a>
            <a href="#how">
              <Button variant="soft" size="lg">
                How it works
              </Button>
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> HIPAA compliant</div>
            <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> 24/7 access</div>
            <div className="flex items-center gap-2">⭐ 4.9 from 12k+ reviews</div>
          </div>
        </div>

        <div className="relative animate-fade-up" style={{ animationDelay: "0.15s" }}>
          <div className="relative rounded-[2rem] overflow-hidden shadow-elevated">
            <img
              src={heroDoctor}
              alt="Telemedicine doctor on a video consultation with Instant Clinic"
              width={1280}
              height={1280}
              className="w-full h-full object-cover aspect-square"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-transparent" />
          </div>

          {/* floating cards */}
          <div className="absolute -left-4 lg:-left-10 bottom-10 bg-card rounded-2xl shadow-elevated p-4 flex items-center gap-3 animate-float w-[230px]">
            <div className="w-10 h-10 rounded-xl bg-primary/10 grid place-items-center">
              <Video className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Live consultation</div>
              <div className="text-sm font-semibold">Dr. Amara · 02:14</div>
            </div>
          </div>

          <div className="absolute -right-2 lg:-right-6 top-12 bg-card rounded-2xl shadow-elevated p-4 animate-float w-[210px]" style={{ animationDelay: "1s" }}>
            <div className="text-xs text-muted-foreground mb-1">Prescription sent</div>
            <div className="text-sm font-semibold">Pharmacy · 0.4 mi away</div>
            <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full w-4/5 bg-gradient-accent rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
