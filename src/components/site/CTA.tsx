import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const CTA = () => {
  const [patients, setPatients] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data, error } = await supabase.functions.invoke("public-stats");
      if (cancelled || error || !data) return;
      setPatients(Number((data as { patients_count?: number }).patients_count) || 0);
    };
    load();
    // keep the number fresh while the page stays open
    const id = setInterval(load, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <section className="py-24 lg:py-32 bg-background">
      <div className="container">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-hero text-primary-foreground p-12 lg:p-20 text-center shadow-elevated">
          <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-glow/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-accent/20 blur-3xl" />

          <div className="relative max-w-2xl mx-auto">
            <h2 className="font-display text-4xl lg:text-6xl font-semibold tracking-tight leading-tight">
              Your next doctor is one tap away.
            </h2>
            <p className="mt-5 text-primary-foreground/90 text-lg">
              {patients === null
                ? "Join the patients getting better, faster care with Instant Clinic."
                : `Join ${patients.toLocaleString("en-IN")} registered ${
                    patients === 1 ? "patient" : "patients"
                  } getting better, faster care with Instant Clinic.`}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <a href="/auth">
                <Button variant="accent" size="lg">
                  Start a visit <ArrowRight className="w-4 h-4" />
                </Button>
              </a>
              <a href="/auth">
                <Button variant="outline" size="lg" className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  Sign in
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
