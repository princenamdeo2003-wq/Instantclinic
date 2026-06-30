import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Stethoscope } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const formatCount = (n: number) => {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k+`;
  if (n >= 100) return `${n}+`;
  return `${n}`;
};

const Stats = () => {
  const [counts, setCounts] = useState({ patients: 0, doctors: 0, appts: 0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Public stats are served through an edge function so that the underlying
      // SECURITY DEFINER `public_stats()` RPC is not callable by anonymous users.
      const { data, error } = await supabase.functions.invoke("public-stats");
      if (cancelled || error || !data) return;
      const row = data as { patients_count: number; doctors_count: number; appointments_count: number };
      setCounts({
        patients: Number(row.patients_count) || 0,
        doctors: Number(row.doctors_count) || 0,
        appts: Number(row.appointments_count) || 0,
      });
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const stats = [
    { v: loaded ? formatCount(counts.patients) : "—", l: "Patients treated" },
    { v: loaded ? formatCount(counts.doctors) : "—", l: "Verified doctors" },
    { v: loaded ? formatCount(counts.appts) : "—", l: "Consultations booked" },
    { v: "24/7", l: "Always open" },
  ];

  return (
    <section className="py-16 lg:py-20 bg-primary text-primary-foreground">
      <div className="container">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {stats.map((s) => (
            <div key={s.l} className="text-center lg:text-left">
              <div className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">{s.v}</div>
              <div className="mt-2 text-sm text-primary-foreground/90">{s.l}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-10 border-t border-primary-foreground/15">
          <div className="text-center sm:text-left">
            <h3 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">
              Real patients. Real doctors. Real care.
            </h3>
            <p className="mt-2 text-sm text-primary-foreground/85">
              Book a verified doctor and get treated — from anywhere in India.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/doctors">
              <Button variant="accent" size="lg">
                Book a doctor <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/auth?role=patient&intent=consult">
              <Button
                variant="outline"
                size="lg"
                className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Stethoscope className="w-4 h-4" /> Get treatment
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Stats;
