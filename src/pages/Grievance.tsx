import { useEffect, useState } from "react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema, webPageSchema } from "@/lib/seoHelpers";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { GRIEVANCE_EMAIL } from "@/lib/consent";
import { NotForEmergenciesNote } from "@/components/ConsentGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Loader2, Mail, Scale } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "clinical_safety", label: "Clinical safety / medical concern" },
  { value: "billing", label: "Billing, payment or refund" },
  { value: "privacy", label: "Privacy / my data" },
  { value: "consent_withdrawal", label: "Withdraw my consent" },
  { value: "doctor_conduct", label: "Doctor conduct" },
  { value: "technical", label: "Technical problem (app, video call, booking)" },
  { value: "other", label: "Other" },
] as const;

const Grievance = () => {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [category, setCategory] = useState<string>("other");
  const [appointmentRef, setAppointmentRef] = useState("");
  const [description, setDescription] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);

  useEffect(() => {
    applySeo({
      title: "Grievance Redressal | InstantClinic",
      description:
        "Raise a grievance with InstantClinic — clinical safety, billing, privacy, consent withdrawal, doctor conduct or technical issues. Acknowledged within 48 hours, resolution targeted within 30 days.",
      canonical: `${SITE_URL}/grievance`,
      image: `${SITE_URL}/og-image.jpg`,
      keywords: [
        "InstantClinic grievance",
        "InstantClinic complaint",
        "telemedicine grievance India",
        "InstantClinic refund complaint",
      ],
      jsonLd: [
        organizationSchema,
        webPageSchema({
          name: "Grievance Redressal | InstantClinic",
          url: `${SITE_URL}/grievance`,
          description:
            "Submit a grievance to InstantClinic. We acknowledge within 48 hours and aim to resolve within 30 days.",
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Grievance Redressal", url: "/grievance" },
        ]),
      ],
    });
  }, []);

  const mailtoHref = () => {
    const label = CATEGORIES.find((c) => c.value === category)?.label ?? category;
    const subject = encodeURIComponent(`Grievance: ${label}`);
    const body = encodeURIComponent(
      [
        `Name: ${name}`,
        `Contact: ${contact}`,
        `Category: ${label}`,
        appointmentRef ? `Appointment reference: ${appointmentRef}` : "",
        "",
        description,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    return `mailto:${GRIEVANCE_EMAIL}?subject=${subject}&body=${body}`;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return; // bot trap: silently ignore
    if (!name.trim() || !contact.trim() || !description.trim()) {
      toast.error("Please fill your name, contact and a description.");
      return;
    }
    setBusy(true);
    setSubmitFailed(false);
    // Client-generated id: shown as the ticket reference. The grievances
    // table has no public SELECT policy, so we never read the row back.
    const id = crypto.randomUUID();
    try {
      const { error } = await (supabase as any).from("grievances").insert({
        id,
        user_id: user?.id ?? null,
        name: name.trim(),
        contact: contact.trim(),
        category,
        appointment_ref: appointmentRef.trim() || null,
        description: description.trim(),
      });
      if (error) throw error;
      setTicketId(id);
    } catch (err) {
      console.warn("[grievance] insert failed (table may not be applied yet)", err);
      setSubmitFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section aria-labelledby="grievance-heading" className="pt-36 pb-12 lg:pb-16 bg-gradient-soft">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-6">
            <Scale className="w-4 h-4" />
            Grievance Redressal
          </div>
          <h1 id="grievance-heading" className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            Raise a grievance
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Something went wrong with a consultation, billing, privacy or a doctor? Tell us here.
            We acknowledge every grievance within <strong>48 hours</strong> and aim to resolve it
            within <strong>30 days</strong>. You can also email{" "}
            <a href={`mailto:${GRIEVANCE_EMAIL}`} className="underline text-primary">
              {GRIEVANCE_EMAIL}
            </a>
            .
          </p>
          <div className="max-w-2xl mx-auto mt-6 text-left">
            <NotForEmergenciesNote />
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-background">
        <div className="container max-w-2xl">
          {ticketId ? (
            <Card className="p-6 space-y-3">
              <p className="flex items-center gap-2 font-semibold text-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Grievance submitted
              </p>
              <p className="text-sm text-muted-foreground">
                Your ticket reference is{" "}
                <span className="font-mono font-semibold text-foreground">
                  {ticketId.slice(0, 8).toUpperCase()}
                </span>
                . Please quote it in any follow-up.
              </p>
              <p className="text-sm text-muted-foreground">
                We will acknowledge your grievance within 48 hours and aim to resolve it within
                30 days. If you do not hear from us, escalate by emailing{" "}
                <a href={`mailto:${GRIEVANCE_EMAIL}`} className="underline text-primary">
                  {GRIEVANCE_EMAIL}
                </a>{" "}
                with your ticket reference.
              </p>
            </Card>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <div className="space-y-2">
                <Label htmlFor="gr-name">Your name</Label>
                <Input
                  id="gr-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  required
                  autoComplete="name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gr-contact">Email or mobile number (so we can reply)</Label>
                <Input
                  id="gr-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  maxLength={200}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gr-category">Category</Label>
                <select
                  id="gr-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="gr-appt">Appointment reference (optional)</Label>
                <Input
                  id="gr-appt"
                  value={appointmentRef}
                  onChange={(e) => setAppointmentRef(e.target.value)}
                  maxLength={120}
                  placeholder="Appointment date, doctor name, or booking id"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gr-desc">Describe the problem</Label>
                <Textarea
                  id="gr-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={5000}
                  rows={6}
                  required
                  placeholder="What happened, and what outcome are you looking for?"
                />
              </div>

              {/* Honeypot: hidden from people, catches simple bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="gr-website">Website</label>
                <input
                  id="gr-website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {submitFailed && (
                <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
                  <p>
                    We could not submit the form right now. Please send the same details by email
                    instead — it reaches the same grievance inbox and the same 48-hour
                    acknowledgement / 30-day resolution timelines apply.
                  </p>
                  <a
                    href={mailtoHref()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Mail className="w-3.5 h-3.5" /> Email {GRIEVANCE_EMAIL}
                  </a>
                </div>
              )}

              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit grievance"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Acknowledgement within 48 hours · resolution targeted within 30 days · escalation:{" "}
                <a href={`mailto:${GRIEVANCE_EMAIL}`} className="underline">
                  {GRIEVANCE_EMAIL}
                </a>
              </p>
            </form>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default Grievance;
