import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Stethoscope, Loader2, KeyRound } from "lucide-react";
import { toast } from "sonner";

const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Too long")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/[0-9]/, "Include a number");

const ResetPassword = () => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");

  useEffect(() => {
    import("@/lib/seo").then(({ applySeo }) =>
      applySeo({
        title: "Reset your password — Instant Clinic",
        description: "Securely set a new password for your Instant Clinic account.",
        canonical: "https://www.instantclinic.online/reset-password",
        robots: "noindex, nofollow",
      })
    );
  }, []);

  // The recovery link Supabase sends opens this page with a session
  // already established (recovery type). We just need to confirm a session exists.
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;
      if (session) {
        setReady(true);
      } else {
        // Wait briefly for the SDK to process the URL fragment.
        const sub = supabase.auth.onAuthStateChange((event, sess) => {
          if (cancelled) return;
          if (event === "PASSWORD_RECOVERY" || sess) setReady(true);
        });
        // Cleanup
        setTimeout(() => sub.data.subscription.unsubscribe(), 5000);
      }
    };
    check();
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pw1 !== pw2) return toast.error("Passwords don't match");
    const pv = passwordSchema.safeParse(pw1);
    if (!pv.success) return toast.error(pv.error.issues[0].message);

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pv.data });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated. You're signed in.");
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen grid place-items-center p-6 bg-background">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2 mb-8 justify-center">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-hero text-primary-foreground">
            <Stethoscope className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-semibold">Instant Clinic</span>
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary">
              <KeyRound className="w-5 h-5 text-primary" />
            </span>
            <h1 className="font-display text-2xl font-semibold">Set a new password</h1>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Choose a strong password you haven't used before.
          </p>

          {!ready ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Verifying your reset link…
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rp-pw1">New password</Label>
                <Input
                  id="rp-pw1"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={pw1}
                  onChange={(e) => setPw1(e.target.value)}
                  autoComplete="new-password"
                />
                <p className="text-[11px] text-muted-foreground">
                  At least 8 characters, with a letter and a number.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rp-pw2">Confirm new password</Label>
                <Input
                  id="rp-pw2"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update password"}
              </Button>
              <Link
                to="/auth"
                className="block text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Back to sign in
              </Link>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
