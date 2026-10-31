import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Video, ShieldCheck, Building2, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import QuickConsultDialog from "@/components/site/QuickConsultDialog";
import HeroSymptomSlide from "@/components/site/HeroSymptomSlide";
import heroSlide1 from "@/assets/hero-slide-1.jpg";
import heroSlide2 from "@/assets/hero-slide-2.jpg";
import heroSlide3 from "@/assets/hero-slide-3.jpg";

const SLIDES = [
  { src: heroSlide1, alt: "Indian doctor consulting a patient online via video call" },
  { src: heroSlide2, alt: "Patient at home talking to a doctor on a smartphone video consultation" },
  { src: heroSlide3, alt: "Doctor writing a digital prescription on a tablet in a hospital" },
];

// photos + 1 symptom-checker slide
const SLIDE_COUNT = SLIDES.length + 1;
const SLIDE_INTERVAL_MS = 5000;

const Hero = () => {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % SLIDE_COUNT), SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-32 overflow-hidden bg-background">
      {/* subtle editorial backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-soft opacity-60" />
      <div className="pointer-events-none absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full bg-primary-glow/10 blur-3xl" />

      <div className="container relative grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left: editorial copy */}
        <div className="lg:col-span-7 animate-fade-up">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card/70 backdrop-blur border border-border/70 mb-8">
            <span className="relative flex w-1.5 h-1.5">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-primary-glow" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
            </span>
            <span className="text-[11px] tracking-[0.14em] uppercase font-medium text-foreground/80">
              Doctors online · Avg. wait 4 min
            </span>
          </div>

          <h1 className="font-display text-[2.75rem] sm:text-6xl lg:text-[5.25rem] font-semibold leading-[0.98] tracking-[-0.02em] text-foreground">
            Online Doctor Consultation
            <br />
            <span className="italic font-normal text-primary">in India, 24/7</span>
          </h1>


          <p className="mt-7 text-lg lg:text-xl text-muted-foreground max-w-xl leading-[1.55]">
            Consult verified doctors online across India — a virtual doctor
            visit by video or chat, available 24/7, with digital prescriptions
            and follow-ups included. Prefer the clinic? Book an offline
            appointment with live token tracking.
          </p>

          <div className="mt-10 flex flex-wrap gap-3 items-center">
            <QuickConsultDialog
              trigger={
                <Button variant="hero" size="xl" className="shadow-elevated" aria-label="Start a quick consult">
                  <Video className="w-5 h-5" /> Consult now <ArrowRight className="w-5 h-5" />
                </Button>
              }
            />
            <Link to="/book-offline">
              <Button variant="soft" size="xl" aria-label="Book an offline clinic appointment">
                <Building2 className="w-5 h-5" /> Book offline appointment
              </Button>
            </Link>

            <Link to="/auth?role=doctor&redirect=%2Fonboarding%3Frole%3Ddoctor">
              <Button variant="outline" size="xl" aria-label="Register as a doctor">
                <Stethoscope className="w-5 h-5" /> Register as doctor
              </Button>
            </Link>
            <Link to="/hospital">
              <Button variant="outline" size="xl" aria-label="Register as hospital or clinic">
                <Building2 className="w-5 h-5" /> Register as hospital or clinic
              </Button>
            </Link>

            <a href="#how" className="text-sm font-medium text-foreground/70 hover:text-foreground underline-offset-4 hover:underline px-2 py-2">
              See how it works
            </a>
          </div>

          {/* refined trust row */}
          <div className="mt-12 pt-8 border-t border-border/60 flex flex-wrap items-center gap-x-10 gap-y-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Secure & private consultations</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-foreground text-base font-semibold tracking-tight">24/7</span>
              <span>· Always available</span>
            </div>
          </div>

        </div>

        {/* Right: auto-sliding hero photos + AI symptom checker slide */}
        <div className="lg:col-span-5 relative animate-fade-up" style={{ animationDelay: "0.15s" }}>
          <div className="relative rounded-[2rem] overflow-hidden shadow-elevated bg-secondary aspect-[3/2]">
            {SLIDES.map((s, i) => (
              <img
                key={s.src}
                src={s.src}
                alt={s.alt}
                width={1200}
                height={800}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${i === slide ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                // @ts-ignore - valid HTML attribute
                fetchpriority={i === 0 ? "high" : "auto"}
              />
            ))}
            <div
              className={`absolute inset-0 transition-opacity duration-1000 ${slide === SLIDES.length ? "opacity-100" : "opacity-0 pointer-events-none"}`}
            >
              <HeroSymptomSlide onInteract={() => setPaused(true)} />
            </div>
            <div className="absolute bottom-3 right-4 flex gap-1.5 z-10">
              {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={i === SLIDES.length ? "Show AI symptom checker" : `Show photo ${i + 1}`}
                  onClick={() => { setSlide(i); setPaused(i === SLIDES.length); }}
                  className={`h-1.5 rounded-full transition-all duration-500 ${i === slide ? "w-5 bg-primary" : "w-1.5 bg-foreground/40"}`}
                />
              ))}
            </div>
          </div>

          <div className="absolute -left-3 lg:-left-8 bottom-8 bg-card/95 backdrop-blur rounded-2xl shadow-elevated px-4 py-3 flex items-center gap-3 animate-float w-[230px] border border-border/60">
            <div className="w-9 h-9 rounded-xl bg-primary/10 grid place-items-center shrink-0">
              <Video className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Live consultation</div>
              <div className="text-sm font-semibold truncate">Dr. Amara · 02:14</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
