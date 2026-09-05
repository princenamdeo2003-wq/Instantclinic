import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Stethoscope, User, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";

const Onboarding = () => {
  const { user, roles, refreshRoles } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [busy, setBusy] = useState<"doctor" | "patient" | null>(null);
  const autoRan = useRef(false);

  useEffect(() => {
    applySeo({
      title: "Choose your role — Instant Clinic onboarding",
      description:
        "Tell us if you're joining Instant Clinic as a patient seeking online consultations or a verified doctor offering appointments.",
      canonical: "https://www.instantclinic.online/onboarding",
      robots: "noindex, follow",
    });
  }, []);

  const choose = async (role: "doctor" | "patient") => {
    if (!user) return;
    setBusy(role);
    if (roles.includes(role)) {
      navigate(role === "doctor" ? "/doctor/profile" : "/patient/profile", { replace: true });
      return;
    }
    const { error } = await supabase.from("user_roles").insert({ user_id: user.id, role });
    if (error && !/duplicate|unique/i.test(error.message)) {
      setBusy(null);
      return toast.error(error.message);
    }
    if (role === "patient") {
      await supabase.from("patients").insert({ user_id: user.id });
    }
    await refreshRoles();
    toast.success(`You're set up as a ${role}. Please complete your profile.`);
    navigate(role === "doctor" ? "/doctor/profile" : "/patient/profile", { replace: true });
  };

  // "Register as doctor" entry point: finish role selection automatically.
  useEffect(() => {
    if (autoRan.current || !user) return;
    if (searchParams.get("role") !== "doctor") return;
    autoRan.current = true;
    choose("doctor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, searchParams]);


  return (
    <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
      <div className="w-full max-w-3xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-center tracking-tight mb-3">
          How will you use Instant Clinic?
        </h1>
        <p className="text-center text-muted-foreground mb-12">Choose your role to continue.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Card
            className="p-8 cursor-pointer hover:shadow-elevated hover:-translate-y-1 transition-smooth border-2 hover:border-primary"
            onClick={() => !busy && choose("patient")}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/10 grid place-items-center mb-5">
              <User className="w-7 h-7 text-primary" />
            </div>
            <h3 className="font-display text-2xl font-semibold mb-2">I'm a patient</h3>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6">
              Book consultations, manage prescriptions, and meet with doctors online.
            </p>
            <Button variant="hero" className="w-full rounded-full" disabled={!!busy}>
              {busy === "patient" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Continue as patient"}
            </Button>
          </Card>

          <Card
            className="p-8 cursor-pointer hover:shadow-elevated hover:-translate-y-1 transition-smooth border-2 hover:border-primary"
            onClick={() => !busy && choose("doctor")}
          >
            <div className="w-14 h-14 rounded-2xl bg-accent/15 grid place-items-center mb-5">
              <Stethoscope className="w-7 h-7 text-accent" />
            </div>
            <h3 className="font-display text-2xl font-semibold mb-2">I'm a doctor</h3>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6">
              Set up your profile, accept appointments, and issue digital prescriptions.
              <span className="block mt-2 text-xs">Account requires admin approval.</span>
            </p>
            <Button variant="accent" className="w-full rounded-full" disabled={!!busy}>
              {busy === "doctor" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Continue as doctor"}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
