import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";

import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Stethoscope, Loader2, Smartphone, Mail, KeyRound, ArrowLeft, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import {
  CONSENT_VERSION,
  MARKETING_CONSENT_EN,
  MARKETING_CONSENT_HI,
  TERMS_CONSENT_EN,
  TERMS_CONSENT_HI,
  recordConsent,
} from "@/lib/consent";

const emailSchema = z.string().trim().email("Enter a valid email").max(255);
const passwordSchema = z.string().min(6, "Min 6 characters").max(72);
const nameSchema = z.string().trim().min(2, "Enter your name").max(100);
// E.164-ish: optional +, 7–15 digits
const phoneSchema = z.string().trim().regex(/^\+?[0-9]{7,15}$/, "Enter a valid mobile number");
const otpSchema = z.string().trim().regex(/^[0-9]{6}$/, "Enter the 6-digit code");

/**
 * Accepts only a safe same-origin relative path (e.g. "/patient?tab=1").
 * Rejects absolute URLs, protocol-relative ("//evil.com"), backslash tricks
 * ("/\evil.com") and anything that resolves to another origin.
 */
const safeNextPath = (raw: string): string => {
  if (!raw) return "";
  const value = raw.trim();
  if (!value.startsWith("/")) return "";
  if (/^\/[/\\]/.test(value)) return "";
  if (/[\u0000-\u001f\s]/.test(value)) return "";
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin) return "";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "";
  }
};

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, roles, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  // Terms/privacy/18+ consent gates account creation (sign-up, OTP request
  // which creates users, and OAuth). Marketing is a separate opt-in.
  const [agreed, setAgreed] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  // Same-origin relative return path (used by the OAuth consent flow and by
  // "Register as doctor" style entry points that pass ?redirect=).
  const rawNext = searchParams.get("next") ?? searchParams.get("redirect") ?? "";
  const roleHint = searchParams.get("role") ?? "";
  const nextPath = useMemo(() => {
    const p = safeNextPath(rawNext);
    if (p) return p;
    if (roleHint === "doctor") return "/onboarding?role=doctor";
    return "";
  }, [rawNext, roleHint]);

  const returnUrl = nextPath ? `${window.location.origin}${nextPath}` : window.location.origin;


  // Inline error state
  type Scope = "signin" | "signup" | "otp" | "oauth" | "forgot";
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<{ scope: Scope; message: string; retry?: () => void } | null>(null);
  const clearScope = (scope: Scope) => {
    setAlert((a) => (a?.scope === scope ? null : a));
    setFieldErrors({});
  };
  const clearField = (id: string) =>
    setFieldErrors((p) => (p[id] ? { ...p, [id]: "" } : p));

  const FieldError = ({ id }: { id: string }) =>
    fieldErrors[id] ? (
      <p id={`${id}-error`} role="alert" className="text-xs text-destructive flex items-center gap-1">
        <AlertCircle className="w-3 h-3 shrink-0" /> {fieldErrors[id]}
      </p>
    ) : null;

  const FormAlert = ({ scope }: { scope: Scope }) =>
    alert && alert.scope === scope ? (
      <div
        role="alert"
        className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive space-y-2"
      >
        <p className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{alert.message}</span>
        </p>
        {alert.retry && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => alert.retry?.()}
            className="h-8"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try again
          </Button>
        )}
      </div>
    ) : null;

  const inputProps = (id: string) => ({
    "aria-invalid": Boolean(fieldErrors[id]),
    "aria-describedby": fieldErrors[id] ? `${id}-error` : undefined,
    onChange: () => clearField(id),
    className: fieldErrors[id] ? "border-destructive focus-visible:ring-destructive" : undefined,
  });

  // OTP state
  const [otpStep, setOtpStep] = useState<"request" | "verify">("request");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpPhone, setOtpPhone] = useState("");


  // Forgot password
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  useEffect(() => {
    applySeo({
      title: "Sign in or create account — InstantClinic",
      description:
        "Sign in to InstantClinic or create a free account to book doctors, manage appointments and access available digital prescriptions.",
      canonical: "https://www.instantclinic.online/auth",
      robots: "noindex, follow",
    });
  }, []);

  // Surface a clear message when the return link is unusable, or when the
  // identity provider bounced back with an error.
  useEffect(() => {
    if (rawNext && !nextPath) {
      toast.error("That sign-in link looked unsafe, so we'll take you to the home page after signing in.");
    }
  }, [rawNext, nextPath]);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = searchParams.get("error") ?? searchParams.get("error_code") ?? hash.get("error") ?? hash.get("error_code");
    if (!code) return;
    const detail = searchParams.get("error_description") ?? hash.get("error_description") ?? "";
    const text = `${code} ${detail}`;
    let message = "Sign-in couldn't be completed. Please try again.";
    if (/access_denied|denied|cancel/i.test(text)) {
      message = "You cancelled the sign-in. Please try again when you're ready.";
    } else if (/redirect|bad_oauth_state|state/i.test(text)) {
      message = "Sign-in couldn't return to InstantClinic securely. Please start again from this page.";
    } else if (/expired|otp_expired/i.test(text)) {
      message = "That link has expired. Request a new one and try again.";
    } else if (/provider|unsupported/i.test(text)) {
      message = "That sign-in method isn't available right now. Please use email instead.";
    } else if (detail) {
      message = decodeURIComponent(detail.replace(/\+/g, " "));
    }
    setAlert({ scope: "oauth", message });
    window.history.replaceState({}, "", window.location.pathname);
  }, [searchParams]);



  // Record terms/privacy (+ optional marketing) consent once a session
  // exists. The pending flag is set before sign-up/OTP/OAuth so consent is
  // captured even when auth redirects away and back. Graceful: if the
  // patient_consents table is not applied yet, recordConsent keeps a local
  // copy and never blocks sign-in.
  useEffect(() => {
    if (!user) return;
    try {
      const raw = window.localStorage.getItem("ic_pending_consent");
      if (!raw) return;
      window.localStorage.removeItem("ic_pending_consent");
      const pending = JSON.parse(raw) as { marketing?: boolean };
      void recordConsent({ userId: user.id, consentType: "terms_privacy", guardianDeclaration: true });
      if (pending.marketing) {
        void recordConsent({ userId: user.id, consentType: "marketing", guardianDeclaration: true });
      }
    } catch { /* ignore */ }
  }, [user]);

  const stashPendingConsent = () => {
    try {
      window.localStorage.setItem(
        "ic_pending_consent",
        JSON.stringify({ version: CONSENT_VERSION, marketing: marketingOptIn }),
      );
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (loading || !user) return;
    if (nextPath) navigate(nextPath, { replace: true });
    else if (roles.includes("admin")) navigate("/admin", { replace: true });
    else if (roles.includes("doctor")) navigate("/doctor", { replace: true });
    else if (roles.includes("patient")) navigate("/patient", { replace: true });
    else navigate("/onboarding", { replace: true });
  }, [user, roles, loading, navigate, nextPath]);


  // ---- Password sign-in ----
  const submitSignIn = async (email: string, password: string) => {
    clearScope("signin");
    const ev = emailSchema.safeParse(email);
    const pv = passwordSchema.safeParse(password);
    const fe: Record<string, string> = {};
    if (!ev.success) fe["si-email"] = ev.error.issues[0].message;
    if (!pv.success) fe["si-password"] = pv.error.issues[0].message;
    if (Object.keys(fe).length) return setFieldErrors((p) => ({ ...p, ...fe }));

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: ev.data!, password: pv.data! });
    setBusy(false);
    if (error) {
      const m = error.message || "";
      let message = m;
      if (/invalid login credentials/i.test(m)) message = "That email and password don't match. Check them and try again.";
      else if (/email not confirmed/i.test(m)) message = "Please confirm your email address first, then sign in.";
      else if (/rate limit|too many/i.test(m)) message = "Too many attempts. Please wait a minute and try again.";
      else if (/network|fetch|timeout/i.test(m)) message = "Network problem. Check your connection and try again.";
      return setAlert({ scope: "signin", message, retry: () => submitSignIn(email, password) });
    }
    toast.success("Welcome back!");
  };

  const handleSignIn = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    return submitSignIn(String(fd.get("email") || ""), String(fd.get("password") || ""));
  };

  // ---- Sign up ----
  const submitSignUp = async (name: string, email: string, password: string, phone: string) => {
    clearScope("signup");
    if (!agreed) {
      return setAlert({ scope: "signup", message: "Please tick the box confirming you are 18+ (or a guardian) and agree to the Terms & Privacy Policy." });
    }
    const nv = nameSchema.safeParse(name);
    const ev = emailSchema.safeParse(email);
    const pv = passwordSchema.safeParse(password);
    const ph = phone ? phoneSchema.safeParse(phone) : null;
    const fe: Record<string, string> = {};
    if (!nv.success) fe["su-name"] = nv.error.issues[0].message;
    if (!ev.success) fe["su-email"] = ev.error.issues[0].message;
    if (!pv.success) fe["su-password"] = pv.error.issues[0].message;
    if (ph && !ph.success) fe["su-phone"] = ph.error.issues[0].message;
    if (Object.keys(fe).length) return setFieldErrors((p) => ({ ...p, ...fe }));

    stashPendingConsent();
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: ev.data!,
      password: pv.data!,
      options: {
        data: { full_name: nv.data!, consent_version: CONSENT_VERSION, marketing_opt_in: marketingOptIn, ...(ph?.success ? { phone: ph.data } : {}) },
        emailRedirectTo: returnUrl,
      },
    });
    setBusy(false);
    if (error) {
      const m = error.message || "";
      if ((error as { code?: string }).code === "weak_password" || /weak/i.test(m)) {
        return setFieldErrors((p) => ({
          ...p,
          "su-password": "This password appears in known data breaches. Pick a stronger, unique one.",
        }));
      }
      if (/already registered|already been registered/i.test(m)) {
        return setFieldErrors((p) => ({ ...p, "su-email": "This email is already registered — try signing in instead." }));
      }
      const message = /network|fetch|timeout/i.test(m)
        ? "Network problem. Check your connection and try again."
        : m || "We couldn't create your account. Please try again.";
      return setAlert({ scope: "signup", message, retry: () => submitSignUp(name, email, password, phone) });
    }
    toast.success("Account created! You're all set.");
  };

  const handleSignUp = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    return submitSignUp(
      String(fd.get("name") || ""),
      String(fd.get("email") || ""),
      String(fd.get("password") || ""),
      String(fd.get("phone") || "").trim(),
    );
  };

  const oauthErrorMessage = (provider: string, raw?: string) => {
    const m = raw ?? "";
    if (/popup|closed|cancel|denied|access_denied/i.test(m)) return `${provider} sign-in was cancelled. Please try again.`;
    if (/unsupported provider|provider is not enabled/i.test(m)) return `${provider} sign-in isn't available right now. Please use email instead.`;
    if (/network|fetch|timeout/i.test(m)) return "Network problem. Check your connection and try again.";
    if (/redirect/i.test(m)) return `${provider} sign-in couldn't return to the site. Please try again.`;
    return m || `${provider} sign-in failed. Please try again.`;
  };

  const handleOAuth = async (provider: "google" | "apple", label: string) => {
    clearScope("oauth");
    if (!agreed) {
      return setAlert({ scope: "oauth", message: "Please tick the box confirming you are 18+ (or a guardian) and agree to the Terms & Privacy Policy first." });
    }
    stashPendingConsent();
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: returnUrl });
      if (result.error) {
        setBusy(false);
        return setAlert({
          scope: "oauth",
          message: oauthErrorMessage(label, result.error.message),
          retry: () => handleOAuth(provider, label),
        });
      }
      if (result.redirected) return; // browser navigates away
      // Popup flow: session is set — the auth effect handles routing.
      setBusy(false);
      toast.success("Signed in!");
    } catch (err) {
      setBusy(false);
      setAlert({
        scope: "oauth",
        message: oauthErrorMessage(label, err instanceof Error ? err.message : undefined),
        retry: () => handleOAuth(provider, label),
      });
    }
  };

  const handleGoogle = () => handleOAuth("google", "Google");
  const handleApple = () => handleOAuth("apple", "Apple");


  // ---- OTP (email) login ----
  const submitRequestOtp = async (email: string, phone: string) => {
    clearScope("otp");
    if (!agreed) {
      return setAlert({ scope: "otp", message: "Please tick the box confirming you are 18+ (or a guardian) and agree to the Terms & Privacy Policy." });
    }
    const ev = emailSchema.safeParse(email);
    const ph = phone ? phoneSchema.safeParse(phone) : null;
    const fe: Record<string, string> = {};
    if (!ev.success) fe["otp-email"] = ev.error.issues[0].message;
    if (ph && !ph.success) fe["otp-phone"] = ph.error.issues[0].message;
    if (Object.keys(fe).length) return setFieldErrors((p) => ({ ...p, ...fe }));
    setOtpPhone(ph?.success ? ph.data : "");

    stashPendingConsent();
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: ev.data!,
      options: {
        emailRedirectTo: returnUrl,
        shouldCreateUser: true,
        data: { consent_version: CONSENT_VERSION, marketing_opt_in: marketingOptIn, ...(ph?.success ? { phone: ph.data } : {}) },
      },
    });
    setBusy(false);
    if (error) {
      const m = error.message || "";
      const message = /rate limit|too many|over_email_send/i.test(m)
        ? "We've sent too many codes recently. Please wait a minute and try again."
        : m || "We couldn't send the code. Please try again.";
      return setAlert({ scope: "otp", message, retry: () => submitRequestOtp(email, phone) });
    }
    setOtpEmail(ev.data!);
    setOtpStep("verify");
    toast.success("Code sent to your email.");
  };

  const handleRequestOtp = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    return submitRequestOtp(String(fd.get("otp-email") || ""), String(fd.get("otp-phone") || "").trim());
  };

  const submitVerifyOtp = async (code: string) => {
    clearScope("otp");
    const ov = otpSchema.safeParse(code);
    if (!ov.success) return setFieldErrors((p) => ({ ...p, "otp-code": ov.error.issues[0].message }));
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: otpEmail, token: ov.data, type: "email" });
    setBusy(false);
    if (error) {
      const m = error.message || "";
      const message = /expired/i.test(m)
        ? "That code has expired. Send yourself a new one."
        : /invalid|token/i.test(m)
          ? "That code isn't correct. Check the email and try again."
          : m || "We couldn't verify the code. Please try again.";
      return setAlert({ scope: "otp", message, retry: () => submitVerifyOtp(code) });
    }
    toast.success("Signed in!");
    // Best-effort: persist phone on profile after first sign-in via OTP.
    if (otpPhone) {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (u) {
        await supabase.from("profiles").update({ phone: otpPhone }).eq("user_id", u.id);
      }
    }
  };

  const handleVerifyOtp = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    return submitVerifyOtp(String(fd.get("otp-code") || ""));
  };

  const handleResendOtp = async () => {
    if (!otpEmail) return;
    clearScope("otp");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: otpEmail,
      options: { emailRedirectTo: returnUrl, shouldCreateUser: true },
    });
    setBusy(false);
    if (error) {
      return setAlert({
        scope: "otp",
        message: /rate limit|too many|over_email_send/i.test(error.message)
          ? "We've sent too many codes recently. Please wait a minute and try again."
          : error.message,
        retry: handleResendOtp,
      });
    }
    toast.success("New code sent.");
  };

  // ---- Forgot password ----
  const submitForgotPassword = async (email: string) => {
    clearScope("forgot");
    const ev = emailSchema.safeParse(email);
    if (!ev.success) return setFieldErrors((p) => ({ ...p, "fp-email": ev.error.issues[0].message }));
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(ev.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      return setAlert({
        scope: "forgot",
        message: /rate limit|too many/i.test(error.message)
          ? "Too many reset requests. Please wait a minute and try again."
          : error.message,
        retry: () => submitForgotPassword(email),
      });
    }
    toast.success("If that email exists, a reset link is on its way.");
    setForgotOpen(false);
    setForgotEmail("");
  };

  const handleForgotPassword = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return submitForgotPassword(forgotEmail);
  };


  const ConsentCheckboxes = ({ idPrefix }: { idPrefix: string }) => (
    <div className="space-y-2.5 rounded-lg border bg-muted/30 p-3">
      <div className="flex items-start gap-2.5">
        <input
          id={`${idPrefix}-agree`}
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <label htmlFor={`${idPrefix}-agree`} className="text-xs leading-snug cursor-pointer">
          {TERMS_CONSENT_EN}{" "}
          <Link to="/terms" className="underline text-primary" target="_blank" rel="noopener noreferrer">Terms</Link>
          {" · "}
          <Link to="/privacy" className="underline text-primary" target="_blank" rel="noopener noreferrer">Privacy Policy</Link>
          <span className="block text-muted-foreground mt-0.5">{TERMS_CONSENT_HI}</span>
        </label>
      </div>
      <div className="flex items-start gap-2.5">
        <input
          id={`${idPrefix}-marketing`}
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
          checked={marketingOptIn}
          onChange={(e) => setMarketingOptIn(e.target.checked)}
        />
        <label htmlFor={`${idPrefix}-marketing`} className="text-xs leading-snug cursor-pointer">
          {MARKETING_CONSENT_EN}
          <span className="block text-muted-foreground mt-0.5">{MARKETING_CONSENT_HI}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-hero text-primary-foreground relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-glow/30 blur-3xl" />
        <div className="absolute bottom-0 -right-20 w-96 h-96 rounded-full bg-accent/20 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-2.5">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-foreground/15">
            <Stethoscope className="w-5 h-5" />
          </span>
          <span className="font-display text-xl font-semibold">InstantClinic</span>
        </Link>
        <div className="relative">
          <h2 className="font-display text-5xl font-semibold leading-tight">
            Care that meets you <em className="italic">where you are</em>.
          </h2>
          <p className="mt-5 text-primary-foreground/90 max-w-md">
            Sign in with email, password, or a one-time code — all in one place.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-8">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-hero text-primary-foreground">
              <Stethoscope className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-semibold">InstantClinic</span>
          </Link>

          <h1 className="font-display text-3xl font-semibold mb-2">Sign in or create your account</h1>
          <p className="text-muted-foreground mb-8">Sign in or create an account to continue.</p>

          <Tabs defaultValue="signin">
            <TabsList className="grid grid-cols-3 w-full mb-6">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="otp">Mobile/OTP</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>

            {/* Password sign-in */}
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4" noValidate>
                <FormAlert scope="signin" />
                <div className="space-y-2">
                  <Label htmlFor="si-email">Email</Label>
                  <Input id="si-email" name="email" type="email" required placeholder="you@example.com" {...inputProps("si-email")} />
                  <FieldError id="si-email" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="si-password">Password</Label>
                    <button
                      type="button"
                      onClick={() => setForgotOpen(true)}
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" /> Forgot password?
                    </button>
                  </div>
                  <Input id="si-password" name="password" type="password" required minLength={6} {...inputProps("si-password")} />
                  <FieldError id="si-password" />
                </div>
                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sign in"}
                </Button>
              </form>
            </TabsContent>


            {/* OTP sign-in */}
            <TabsContent value="otp">
              {otpStep === "request" ? (
                <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
                  <FormAlert scope="otp" />
                  <div className="space-y-2">
                    <Label htmlFor="otp-phone" className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4" /> Mobile number
                    </Label>
                    <Input
                      id="otp-phone"
                      name="otp-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+91 98xxxxxxxx"
                      maxLength={16}
                      {...inputProps("otp-phone")}
                    />
                    <FieldError id="otp-phone" />
                    <p className="text-xs text-muted-foreground">
                      We'll save this on your profile so doctors can contact you.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="otp-email" className="flex items-center gap-2">
                      <Mail className="w-4 h-4" /> Email for the one-time code
                    </Label>
                    <Input
                      id="otp-email"
                      name="otp-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      autoComplete="email"
                      {...inputProps("otp-email")}
                    />
                    <FieldError id="otp-email" />
                  </div>

                  <ConsentCheckboxes idPrefix="otp-consent" />
                  <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy || !agreed}>
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send 6-digit code"}
                  </Button>
                  <p className="text-[11px] text-center text-muted-foreground">
                    No password needed — we'll email you a secure code.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
                  <FormAlert scope="otp" />
                  <button
                    type="button"
                    onClick={() => { setOtpStep("request"); }}
                    className="text-xs text-muted-foreground inline-flex items-center gap-1 hover:text-foreground"
                  >
                    <ArrowLeft className="w-3 h-3" /> Use a different email
                  </button>
                  <div className="space-y-2">
                    <Label htmlFor="otp-code">Enter the 6-digit code</Label>
                    <Input
                      id="otp-code"
                      name="otp-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      placeholder="••••••"
                      aria-invalid={Boolean(fieldErrors["otp-code"])}
                      aria-describedby={fieldErrors["otp-code"] ? "otp-code-error" : undefined}
                      onChange={() => clearField("otp-code")}
                      className={`text-center tracking-[0.5em] text-lg ${fieldErrors["otp-code"] ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    />
                    <FieldError id="otp-code" />

                    <p className="text-xs text-muted-foreground">
                      Sent to <span className="font-medium text-foreground">{otpEmail}</span>
                    </p>
                  </div>
                  <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & sign in"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={handleResendOtp}
                    disabled={busy}
                  >
                    Resend code
                  </Button>
                </form>
              )}
            </TabsContent>

            {/* Sign up */}
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4" noValidate>
                <FormAlert scope="signup" />
                <div className="space-y-2">
                  <Label htmlFor="su-name">Full name</Label>
                  <Input id="su-name" name="name" type="text" required maxLength={100} {...inputProps("su-name")} />
                  <FieldError id="su-name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-email">Email</Label>
                  <Input id="su-email" name="email" type="email" required {...inputProps("su-email")} />
                  <FieldError id="su-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-phone">Mobile (optional)</Label>
                  <Input
                    id="su-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+91 98xxxxxxxx"
                    maxLength={16}
                    {...inputProps("su-phone")}
                  />
                  <FieldError id="su-phone" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-password">Password</Label>
                  <Input id="su-password" name="password" type="password" required minLength={6} {...inputProps("su-password")} />
                  <FieldError id="su-password" />
                </div>

                <ConsentCheckboxes idPrefix="su-consent" />
                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy || !agreed}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-3">
            <FormAlert scope="oauth" />
            <ConsentCheckboxes idPrefix="oauth-consent" />

            <Button onClick={handleGoogle} variant="outline" size="lg" className="w-full" disabled={busy || !agreed}>
              <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Continue with Google
            </Button>

            <Button onClick={handleApple} variant="outline" size="lg" className="w-full" disabled={busy || !agreed}>
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.42 2.2-1.12 3.01-.84.98-2.2 1.74-3.32 1.65a3.6 3.6 0 0 1 1.13-2.9c.79-.87 2.19-1.6 3.31-1.76zM20.7 17.06c-.55 1.28-.82 1.85-1.53 2.98-.99 1.58-2.39 3.55-4.12 3.56-1.54.02-1.93-1-4.02-.99-2.09.01-2.52 1.01-4.06.99-1.73-.02-3.05-1.79-4.04-3.37C.15 15.8-.14 10.6 1.87 7.9c1.19-1.6 3.07-2.53 4.83-2.53 1.8 0 2.93 1 4.42 1 1.44 0 2.32-1 4.4-1 1.57 0 3.24.86 4.42 2.34-3.89 2.13-3.26 7.68 1.06 9.35z"/></svg>
              Continue with Apple
            </Button>
          </div>

          <p className="mt-8 text-xs text-center text-muted-foreground">
            By continuing, you agree to our{" "}
            <Link to="/terms" className="underline hover:text-foreground">Terms</Link> &{" "}
            <Link to="/privacy" className="underline hover:text-foreground">Privacy Policy</Link>.
            {" "}Concerns? <Link to="/grievance" className="underline hover:text-foreground">Grievance page</Link>.
            {" "}Emergency? Call <a href="tel:112" className="font-semibold text-red-600 underline">112</a>.
          </p>
        </div>
      </div>

      {/* Forgot password dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset your password</DialogTitle>
            <DialogDescription>
              Enter the email on your account and we'll send you a secure link to choose a new password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-4" noValidate>
            <FormAlert scope="forgot" />
            <div className="space-y-2">
              <Label htmlFor="fp-email">Email</Label>
              <Input
                id="fp-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => { setForgotEmail(e.target.value); clearField("fp-email"); }}
                placeholder="you@example.com"
                aria-invalid={Boolean(fieldErrors["fp-email"])}
                aria-describedby={fieldErrors["fp-email"] ? "fp-email-error" : undefined}
                className={fieldErrors["fp-email"] ? "border-destructive focus-visible:ring-destructive" : undefined}
              />
              <FieldError id="fp-email" />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="hero" disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send reset link"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Auth;
