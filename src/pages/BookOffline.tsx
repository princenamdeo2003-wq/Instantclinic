import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Building2, MapPin, Search, Loader2, Check, ArrowLeft, ArrowRight, CalendarDays, Clock, User,
} from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import { ConsentGate, EmergencyReasonWarning, NotForEmergenciesNote } from "@/components/ConsentGate";
import { EMPTY_CONSENT, consentPayload, isConsentComplete, recordConsent, type ConsentState } from "@/lib/consent";

type DoctorRow = {
  id: string;
  full_name?: string | null;
  specialty: string | null;
  address: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  qualifications: string | null;
  clinic_visit_hours?: string | null;
};

type Slot = { time: string; available: boolean; past: boolean };

const STEPS = ["Doctor", "Date & time", "Your details", "Confirm"];

const Stepper = ({ step }: { step: number }) => (
  <ol className="flex flex-wrap items-center gap-2 sm:gap-3 mb-8">
    {STEPS.map((label, i) => {
      const state = i < step ? "done" : i === step ? "current" : "todo";
      return (
        <li key={label} className="flex items-center gap-2">
          <span
            className={[
              "grid place-items-center w-7 h-7 rounded-full text-xs font-semibold border",
              state === "done"
                ? "bg-primary text-primary-foreground border-primary"
                : state === "current"
                ? "border-primary text-primary"
                : "border-border text-muted-foreground",
            ].join(" ")}
          >
            {state === "done" ? <Check className="w-3.5 h-3.5" /> : i + 1}
          </span>
          <span
            className={`text-sm ${state === "todo" ? "text-muted-foreground" : "text-foreground font-medium"}`}
          >
            {label}
          </span>
          {i < STEPS.length - 1 && <span className="hidden sm:block w-6 h-px bg-border" />}
        </li>
      );
    })}
  </ol>
);

const BookOffline = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [step, setStep] = useState(0);
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [query, setQuery] = useState("");
  const [doctor, setDoctor] = useState<DoctorRow | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");

  const [reason, setReason] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    applySeo({
      title: "Book Offline Doctor Appointment | InstantClinic",
      description:
        "Book an in-clinic doctor appointment near you in a few steps — pick a doctor, choose a time slot, confirm and track your live token number.",
      canonical: "https://www.instantclinic.online/book-offline",
    });
  }, []);

  // Load approved doctors
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", { body: {} });
      if (cancelled) return;
      if (error) {
        setLoadingDoctors(false);
        return;
      }
      const list = ((data as any)?.doctors ?? []) as DoctorRow[];
      setDoctors(list);
      setLoadingDoctors(false);
      const preset = params.get("doctor");
      if (preset) {
        const match = list.find((d) => d.id === preset);
        if (match) {
          setDoctor(match);
          setStep(1);
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load slots for chosen doctor + date
  useEffect(() => {
    if (!doctor || step !== 1) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot("");
    (async () => {
      const { data, error } = await supabase.functions.invoke("list-slots", {
        body: { doctorId: doctor.id, date, tzOffsetMinutes: new Date().getTimezoneOffset() },
      });
      if (cancelled) return;
      setSlots(error ? [] : ((data as any)?.slots ?? []));
      setSlotsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [doctor, date, step]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d) =>
      [d.full_name, d.specialty, d.address].filter(Boolean).join(" ").toLowerCase().includes(q),
    );
  }, [doctors, query]);

  const dayPills = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
      weekday: format(d, "EEE"),
      day: format(d, "d"),
      month: format(d, "MMM"),
    };
  });

  const available = slots.filter((s) => s.available);
  const grouped = {
    Morning: available.filter((s) => new Date(s.time).getHours() < 12),
    Afternoon: available.filter((s) => {
      const h = new Date(s.time).getHours();
      return h >= 12 && h < 17;
    }),
    Evening: available.filter((s) => new Date(s.time).getHours() >= 17),
  };

  const confirm = async () => {
    if (!user) {
      navigate(`/auth?redirect=${encodeURIComponent("/book-offline")}`);
      return;
    }
    if (!doctor || !selectedSlot) return;
    if (!isConsentComplete(consent)) { toast.error("Please tick the consent boxes to confirm your booking"); return; }
    setBusy(true);
    const composedReason = [reason, notes, phone ? `Contact: ${phone}` : ""]
      .filter((s) => s && s.trim())
      .join(" — ");
    const { data, error } = await supabase.functions.invoke("book-appointment", {
      body: {
        doctorId: doctor.id,
        scheduledAt: selectedSlot,
        reason: composedReason || null,
        mode: "book",
        visitType: "clinic",
        consent: consentPayload(consent),
      },
    });
    setBusy(false);
    if (error) {
      let message = "Could not request the appointment.";
      try {
        const payload = await (error as any).context?.json();
        message = payload?.error || message;
      } catch { /* ignore */ }
      toast.error(message);
      return;
    }
    // Consent is normally recorded server-side; fall back to a local record
    // if patient_consents is not applied yet. Never block the booking.
    const newApptId = (data as any)?.appointmentId ?? null;
    if (!(data as any)?.consentRecorded) {
      void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "telemedicine", guardianDeclaration: consent.guardian });
      void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "privacy_data", guardianDeclaration: consent.guardian });
    }
    if (consent.marketing) {
      void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "marketing", guardianDeclaration: consent.guardian });
    }
    setDone(true);
    setStep(3);
    toast.success("Offline appointment requested");
  };

  const canNext = step === 0 ? !!doctor : step === 1 ? !!selectedSlot : true;

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section className="border-b border-border/60 bg-gradient-soft">
        <div className="container pt-32 pb-12 lg:pb-16">
          <Badge variant="secondary" className="mb-4">
            <Building2 className="w-3.5 h-3.5 mr-1" /> In-clinic visit
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight">
            Book an offline doctor appointment
          </h1>
          <p className="mt-4 text-muted-foreground max-w-2xl">
            Choose a doctor (registration details on the profile), pick a clinic slot and confirm. You'll get a token number you
            can track live on the day of your visit.
          </p>
        </div>
      </section>

      <section className="container py-10 lg:py-14 max-w-4xl">
        <Stepper step={step} />

        {/* Step 1 — doctor */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search by doctor name, specialty or city"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={100}
                aria-label="Search doctors"
              />
            </div>

            {loadingDoctors ? (
              <div className="py-16 grid place-items-center text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <p className="py-12 text-center text-muted-foreground">No doctors match that search.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filtered.map((d) => {
                  const active = doctor?.id === d.id;
                  return (
                    <Card
                      key={d.id}
                      onClick={() => setDoctor(d)}
                      className={`p-5 cursor-pointer transition-smooth border-2 ${
                        active ? "border-primary shadow-elevated" : "border-transparent hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={d.photo_url ?? undefined} alt={d.full_name ?? "Doctor"} />
                          <AvatarFallback>{(d.full_name ?? "Dr").slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{drName(d.full_name)}</p>
                          <p className="text-sm text-muted-foreground truncate">{d.specialty}</p>
                          {d.address && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" /> {d.address}
                            </p>
                          )}
                          {d.consultation_fee != null && (
                            <p className="text-xs mt-2 font-medium">₹{d.consultation_fee} consultation</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 2 — date & time */}
        {step === 1 && doctor && (
          <div className="space-y-6">
            <Card className="p-4 flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={doctor.photo_url ?? undefined} alt={doctor.full_name ?? "Doctor"} />
                <AvatarFallback>{(doctor.full_name ?? "Dr").slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-medium truncate">{drName(doctor.full_name)}</p>
                <p className="text-sm text-muted-foreground truncate">{doctor.address}</p>
              </div>
            </Card>

            <div className="space-y-3">
              <Label className="flex items-center gap-2"><CalendarDays className="w-4 h-4" /> Pick a date</Label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {dayPills.map((p) => (
                  <button
                    key={p.iso}
                    type="button"
                    onClick={() => setDate(p.iso)}
                    className={`shrink-0 w-16 py-2 rounded-xl border text-center transition-smooth ${
                      date === p.iso ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <span className="block text-[11px] uppercase tracking-wide">{p.weekday}</span>
                    <span className="block text-lg font-semibold leading-tight">{p.day}</span>
                    <span className="block text-[11px]">{p.month}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label className="flex items-center gap-2"><Clock className="w-4 h-4" /> Pick a slot</Label>
              {slotsLoading ? (
                <div className="py-10 grid place-items-center text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : available.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6">
                  No clinic slots left on this date. Try another day.
                </p>
              ) : (
                Object.entries(grouped)
                  .filter(([, list]) => list.length > 0)
                  .map(([label, list]) => (
                    <div key={label} className="space-y-2">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
                      <div className="flex flex-wrap gap-2">
                        {list.map((s) => (
                          <button
                            key={s.time}
                            type="button"
                            onClick={() => setSelectedSlot(s.time)}
                            className={`px-3 py-2 rounded-lg border text-sm transition-smooth ${
                              selectedSlot === s.time
                                ? "border-primary bg-primary/10 text-primary font-medium"
                                : "border-border hover:border-primary/40"
                            }`}
                          >
                            {format(new Date(s.time), "h:mm a")}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* Step 3 — details */}
        {step === 2 && (
          <div className="space-y-5 max-w-xl">
            <div className="space-y-2">
              <Label htmlFor="bo-reason">Reason for visit</Label>
              <Input
                id="bo-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={120}
                placeholder="Fever, follow-up, check-up…"
              />
              <EmergencyReasonWarning reason={reason} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bo-phone">Contact number (optional)</Label>
              <Input
                id="bo-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={16}
                placeholder="+91 98xxxxxxxx"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bo-notes">Anything the doctor should know? (optional)</Label>
              <Textarea
                id="bo-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                rows={4}
                placeholder="Symptoms, ongoing medication, allergies…"
              />
            </div>
          </div>
        )}

        {/* Step 4 — confirm */}
        {step === 3 && doctor && (
          <div className="space-y-5 max-w-xl">
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{drName(doctor.full_name)}</p>
                  <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                </div>
              </div>
              {doctor.address && (
                <p className="text-sm flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" /> {doctor.address}
                </p>
              )}
              <p className="text-sm flex items-center gap-3">
                <CalendarDays className="w-4 h-4 text-muted-foreground" />
                {selectedSlot ? format(new Date(selectedSlot), "EEEE, MMM d · h:mm a") : "—"}
              </p>
              <p className="text-sm flex items-center gap-3">
                <Building2 className="w-4 h-4 text-muted-foreground" /> In-clinic (offline) visit
              </p>
              {reason && <p className="text-sm text-muted-foreground">Reason: {reason}</p>}
            </Card>

            {!done && (
              <>
                <EmergencyReasonWarning reason={reason} />
                <NotForEmergenciesNote />
                <ConsentGate value={consent} onChange={setConsent} idPrefix="offline-consent" />
              </>
            )}

            {done ? (
              <Card className="p-6 border-primary/40">
                <p className="font-medium mb-2">Appointment requested</p>
                <p className="text-sm text-muted-foreground mb-4">
                  The doctor will confirm shortly. Once confirmed you'll get a token number you can
                  track live from your dashboard.
                </p>
                <Link to="/patient">
                  <Button variant="hero">Go to my appointments</Button>
                </Link>
              </Card>
            ) : !user ? (
              <Card className="p-6">
                <p className="text-sm text-muted-foreground mb-4">
                  Sign in to confirm this clinic appointment.
                </p>
                <Link to={`/auth?redirect=${encodeURIComponent("/book-offline")}`}>
                  <Button variant="hero">Sign in to confirm</Button>
                </Link>
              </Card>
            ) : (
              <Button variant="hero" size="lg" onClick={confirm} disabled={busy || !selectedSlot || !isConsentComplete(consent)}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm appointment"}
              </Button>
            )}
          </div>
        )}

        {/* Nav */}
        {!done && (
          <div className="mt-10 flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {step < 3 && (
              <Button variant="hero" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
};

export default BookOffline;
