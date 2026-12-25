import { drName } from "@/lib/doctorName";
import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { DashboardShell } from "@/components/DashboardShell";
import { PatientTokenTracker } from "@/components/TokenQueue";
import { useAuth } from "@/hooks/useAuth";
import { waDigits, waLink } from "@/lib/whatsapp";
import { fetchDoctorContacts } from "@/lib/doctorContact";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Video, Calendar, FileText, Stethoscope, MapPin, FolderHeart, User, MessageCircle, Building2, Clock, Download, Share2 } from "lucide-react";
import { downloadPrescriptionPdf, sharePrescriptionPdf } from "@/lib/prescriptionPdf";

import { AppointmentChat } from "@/components/AppointmentChat";
import { toast } from "sonner";
import { format } from "date-fns";
import { PatientRecords } from "@/components/PatientRecords";
import { analytics } from "@/lib/analytics";
import PatientHospitalAppointments from "@/components/patient/PatientHospitalAppointments";
import SymptomAssistant from "@/components/patient/SymptomAssistant";
import { ConsentGate, EmergencyReasonWarning, NotForEmergenciesNote } from "@/components/ConsentGate";
import { EMPTY_CONSENT, consentPayload, isConsentComplete, recordConsent, type ConsentState } from "@/lib/consent";

type PatientForm = {
  date_of_birth: string;
  gender: string;
  blood_group: string;
  height_cm: string;
  weight_kg: string;
  address: string;
  allergies: string;
  chronic_conditions: string;
  current_medications: string;
  medical_history: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
};

const EMPTY_PATIENT: PatientForm = {
  date_of_birth: "", gender: "", blood_group: "",
  height_cm: "", weight_kg: "",
  address: "", allergies: "", chronic_conditions: "", current_medications: "",
  medical_history: "", emergency_contact_name: "", emergency_contact_phone: "",
};

const ProfileTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patient, setPatient] = useState<PatientForm>(EMPTY_PATIENT);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: pat }] = await Promise.all([
        supabase.from("profiles").select("full_name, phone").eq("user_id", user.id).maybeSingle(),
        supabase.from("patients").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      if (p) setProfile({ full_name: p.full_name ?? "", phone: p.phone ?? "" });
      if (pat) {
        setPatientId(pat.id);
        setPatient({
          date_of_birth: pat.date_of_birth ?? "",
          gender: pat.gender ?? "",
          blood_group: (pat as any).blood_group ?? "",
          height_cm: (pat as any).height_cm != null ? String((pat as any).height_cm) : "",
          weight_kg: (pat as any).weight_kg != null ? String((pat as any).weight_kg) : "",
          address: pat.address ?? "",
          allergies: (pat as any).allergies ?? "",
          chronic_conditions: (pat as any).chronic_conditions ?? "",
          current_medications: (pat as any).current_medications ?? "",
          medical_history: pat.medical_history ?? "",
          emergency_contact_name: (pat as any).emergency_contact_name ?? "",
          emergency_contact_phone: (pat as any).emergency_contact_phone ?? "",
        });
      }
      setLoading(false);
    })();
  }, [user]);

  const setField = <K extends keyof PatientForm>(k: K, v: string) =>
    setPatient((prev) => ({ ...prev, [k]: v }));

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const fd = new FormData(e.currentTarget);
    const fullName = String(fd.get("full_name") || "").trim();
    if (!fullName) return toast.error("Please enter your full name");

    setSaving(true);

    const { error: profErr } = await supabase.from("profiles").update({
      full_name: fullName,
      phone: String(fd.get("phone") || "").trim() || null,
    }).eq("user_id", user.id);
    if (profErr) { setSaving(false); return toast.error(profErr.message); }

    const numOrNull = (s: string) => {
      const t = s.trim(); if (!t) return null;
      const n = Number(t); return Number.isFinite(n) ? n : null;
    };

    const patPayload: any = {
      date_of_birth: patient.date_of_birth || null,
      gender: patient.gender || null,
      blood_group: patient.blood_group || null,
      height_cm: numOrNull(patient.height_cm),
      weight_kg: numOrNull(patient.weight_kg),
      address: patient.address.trim() || null,
      allergies: patient.allergies.trim() || null,
      chronic_conditions: patient.chronic_conditions.trim() || null,
      current_medications: patient.current_medications.trim() || null,
      medical_history: patient.medical_history.trim() || null,
      emergency_contact_name: patient.emergency_contact_name.trim() || null,
      emergency_contact_phone: patient.emergency_contact_phone.trim() || null,
    };

    let patErr: any = null;
    if (patientId) {
      const { error } = await supabase.from("patients").update(patPayload).eq("id", patientId);
      patErr = error;
    } else {
      const { data: created, error } = await supabase
        .from("patients").insert({ user_id: user.id, ...patPayload }).select("id").maybeSingle();
      patErr = error;
      if (created?.id) setPatientId(created.id);
    }

    setSaving(false);
    if (patErr) toast.error(patErr.message);
    else toast.success("Profile saved successfully");
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <Card className="p-6 lg:p-8 max-w-4xl">
      <form onSubmit={save} className="space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Personal details</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name *</Label>
              <Input id="full_name" name="full_name" defaultValue={profile.full_name} required maxLength={100} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={profile.phone} maxLength={30} placeholder="+91…" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date_of_birth">Date of birth</Label>
              <Input id="date_of_birth" type="date"
                value={patient.date_of_birth} onChange={(e) => setField("date_of_birth", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={patient.gender || undefined} onValueChange={(v) => setField("gender", v)}>
                <SelectTrigger id="gender"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Textarea id="address" rows={2} maxLength={500}
                value={patient.address} onChange={(e) => setField("address", e.target.value)} />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Health profile</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="blood_group">Blood group</Label>
              <Select value={patient.blood_group || undefined} onValueChange={(v) => setField("blood_group", v)}>
                <SelectTrigger id="blood_group"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["A+","A-","B+","B-","AB+","AB-","O+","O-","unknown"].map((g) => (
                    <SelectItem key={g} value={g}>{g === "unknown" ? "Don’t know" : g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="height_cm">Height (cm)</Label>
              <Input id="height_cm" type="number" min="0" step="0.1"
                value={patient.height_cm} onChange={(e) => setField("height_cm", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight_kg">Weight (kg)</Label>
              <Input id="weight_kg" type="number" min="0" step="0.1"
                value={patient.weight_kg} onChange={(e) => setField("weight_kg", e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="allergies">Allergies</Label>
            <Textarea id="allergies" rows={2} maxLength={1000}
              placeholder="e.g. Penicillin, peanuts"
              value={patient.allergies} onChange={(e) => setField("allergies", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="chronic_conditions">Chronic conditions</Label>
            <Textarea id="chronic_conditions" rows={2} maxLength={1000}
              placeholder="e.g. Diabetes Type 2, Hypertension"
              value={patient.chronic_conditions} onChange={(e) => setField("chronic_conditions", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="current_medications">Current medications</Label>
            <Textarea id="current_medications" rows={2} maxLength={1000}
              placeholder="Name, dosage and frequency for each"
              value={patient.current_medications} onChange={(e) => setField("current_medications", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="medical_history">Past medical history</Label>
            <Textarea id="medical_history" rows={4} maxLength={2000}
              placeholder="Surgeries, hospitalisations, family history…"
              value={patient.medical_history} onChange={(e) => setField("medical_history", e.target.value)} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <FolderHeart className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Emergency contact</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="emergency_contact_name">Name</Label>
              <Input id="emergency_contact_name" maxLength={100}
                value={patient.emergency_contact_name}
                onChange={(e) => setField("emergency_contact_name", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency_contact_phone">Phone</Label>
              <Input id="emergency_contact_phone" maxLength={30} placeholder="+91…"
                value={patient.emergency_contact_phone}
                onChange={(e) => setField("emergency_contact_phone", e.target.value)} />
            </div>
          </div>
        </section>

        <Button type="submit" variant="hero" size="lg" disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save profile"}
        </Button>
      </form>
    </Card>
  );
};

const RecordsTab = () => {
  const { user } = useAuth();
  const [patientId, setPatientId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      setPatientId(data?.id ?? null);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;
  return <PatientRecords patientId={patientId} />;
};

const DoctorsTab = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [bookOpen, setBookOpen] = useState<string | null>(null);
  const [presetSlot, setPresetSlot] = useState<string>("");
  const [autoConfirm, setAutoConfirm] = useState<boolean>(false);
  const [presetVisitType, setPresetVisitType] = useState<"online" | "clinic">("online");
  const [nextSlots, setNextSlots] = useState<Record<string, { time: string; slotMinutes: number }[]>>({});

  // After a successful booking from the slot chips, jump to the appointments tab so patients see it instantly.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ autoConfirm?: boolean }>).detail;
      if (detail?.autoConfirm) navigate("/patient");
    };
    window.addEventListener("ic:appointment-booked", handler);
    return () => window.removeEventListener("ic:appointment-booked", handler);
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", {
        body: { limit: 100 },
      });
      if (error) {
        toast.error(error.message);
        setDoctors([]);
        setLoading(false);
        return;
      }

      const list = ((data as { doctors?: any[] })?.doctors ?? []).map((doctor) => ({
        ...doctor,
        profile: { full_name: doctor.full_name },
      }));

      setDoctors(list);
      setLoading(false);

      if (list.length > 0) {
        const { data: ns } = await supabase.functions.invoke("next-slots", {
          body: {
            doctorIds: list.map((d) => d.id),
            tzOffsetMinutes: new Date().getTimezoneOffset(),
            perDoctor: 3,
            lookaheadDays: 14,
          },
        });
        setNextSlots(((ns as any)?.slots) ?? {});
      }
    })();
  }, []);

  // Deep-link: open booking dialog when ?doctor=&slot= is present (from homepage chips)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const doc = params.get("doctor");
    const slot = params.get("slot");
    const visit = params.get("visit");
    if (doc) {
      if (slot) setPresetSlot(slot);
      if (visit === "clinic") setPresetVisitType("clinic");
      setBookOpen(doc);
      const url = new URL(window.location.href);
      url.searchParams.delete("doctor");
      url.searchParams.delete("slot");
      url.searchParams.delete("confirm");
      url.searchParams.delete("visit");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {doctors.length === 0 && <Card className="p-8 col-span-full text-center text-muted-foreground">No doctors available yet. Check back soon.</Card>}
      {doctors.map((d) => (
        <Card key={d.id} className="p-6 flex flex-col">
          <div className="flex items-center gap-4 mb-4">
            <Avatar className="w-14 h-14 ring-2 ring-border">
              {d.photo_url && <AvatarImage src={d.photo_url} alt={d.profile?.full_name} className="object-cover" />}
              <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                <Stethoscope className="w-5 h-5" />
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold truncate">{drName(d.profile?.full_name)}</h3>
              {d.specialty && <div className="text-sm text-primary mt-0.5 truncate">{d.specialty}</div>}
            </div>
          </div>
          <div className="text-xs text-muted-foreground">{d.qualifications}</div>
          {d.address && (
            <div className="text-xs text-muted-foreground mt-2 flex items-start gap-1">
              <MapPin className="w-3 h-3 mt-0.5 shrink-0" /> {d.address}
            </div>
          )}
          {d.bio && <p className="text-sm text-muted-foreground mt-3 line-clamp-3">{d.bio}</p>}
          <div className="mt-4">
            <div className="text-xs font-medium text-muted-foreground mb-2">Next available</div>
            {nextSlots[d.id] === undefined ? (
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => <div key={i} className="h-7 w-20 rounded-md bg-muted animate-pulse" />)}
              </div>
            ) : nextSlots[d.id].length === 0 ? (
              <div className="text-xs text-muted-foreground italic">No openings in the next 14 days</div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {nextSlots[d.id].map((s) => {
                  const dt = new Date(s.time);
                  const label = `${format(dt, "EEE, MMM d")} · ${format(dt, "h:mm a")}`;
                  return (
                    <button
                      key={s.time}
                      type="button"
                      title="Review and book this slot"
                      onClick={() => { setPresetSlot(s.time); setAutoConfirm(false); setBookOpen(d.id); }}
                      className="text-xs px-2.5 py-1 rounded-md border border-border bg-secondary/40 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between mt-5 pt-4 border-t">
            <div className="text-sm">
              <span className="text-muted-foreground">Fee </span>
              <span className="font-semibold">₹{Number(d.consultation_fee || 0).toLocaleString("en-IN")}</span>
            </div>
            <Dialog open={bookOpen === d.id} onOpenChange={(o) => { setBookOpen(o ? d.id : null); if (!o) { setPresetSlot(""); setAutoConfirm(false); setPresetVisitType("online"); } }}>
              <DialogTrigger asChild>
                <Button size="sm" variant="hero" className="rounded-full" onClick={() => { setPresetSlot(""); setAutoConfirm(false); setPresetVisitType("online"); }}>Book</Button>
              </DialogTrigger>
              <BookDialog
                doctor={d}
                initialSlot={bookOpen === d.id ? presetSlot : ""}
                autoConfirm={bookOpen === d.id ? autoConfirm : false}
                initialVisitType={bookOpen === d.id ? presetVisitType : "online"}
                onDone={() => { setBookOpen(null); setPresetSlot(""); setAutoConfirm(false); setPresetVisitType("online"); }}
              />
            </Dialog>
          </div>
        </Card>
      ))}
    </div>
  );
};

const BookDialog = ({ doctor, onDone, initialSlot, autoConfirm, initialVisitType }: { doctor: any; onDone: () => void; initialSlot?: string; autoConfirm?: boolean; initialVisitType?: "online" | "clinic" }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [payMethod, setPayMethod] = useState<"clinic" | "upi">("clinic");
  const [visitType, setVisitType] = useState<"online" | "clinic">(initialVisitType ?? "online");

  const [date, setDate] = useState<string>(() => {
    if (initialSlot) {
      const d = new Date(initialSlot);
      if (!Number.isNaN(d.getTime())) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      }
    }
    return new Date().toISOString().slice(0, 10);
  });
  const [selectedSlot, setSelectedSlot] = useState<string>(initialSlot ?? "");
  const [reason, setReason] = useState("");
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT);
  const [errorInfo, setErrorInfo] = useState<{ stage: string; message: string; code?: string; details?: string; hint?: string } | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slots, setSlots] = useState<{ time: string; available: boolean; past: boolean }[]>([]);

  // Prefill from Quick Consult draft (only when no preset slot)
  useEffect(() => {
    if (initialSlot) return;
    try {
      const raw = sessionStorage.getItem("ic_quick_consult");
      if (!raw) return;
      const draft = JSON.parse(raw) as { symptoms?: string; preferredAt?: string };
      if (draft.symptoms) setReason(draft.symptoms);
      if (draft.preferredAt) {
        const d = new Date(draft.preferredAt);
        if (!Number.isNaN(d.getTime())) setDate(d.toISOString().slice(0, 10));
      }
    } catch { /* ignore */ }
  }, [initialSlot]);

  // Load slots whenever date changes
  useEffect(() => {
    let cancelled = false;
    if (!date) return;
    setSlotsLoading(true);
    setSelectedSlot((prev) => (initialSlot && prev === initialSlot ? prev : ""));
    (async () => {
      const { data, error } = await supabase.functions.invoke("list-slots", {
        body: { doctorId: doctor.id, date, tzOffsetMinutes: new Date().getTimezoneOffset() },
      });
      if (cancelled) return;
      if (error) {
        setSlots([]);
        setSlotsLoading(false);
        return;
      }
      const list = (data as any)?.slots ?? [];
      setSlots(list);
      if (initialSlot && list.some((s: any) => s.time === initialSlot && s.available)) {
        setSelectedSlot(initialSlot);
      }
      setSlotsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [doctor.id, date, initialSlot]);

  const callBookingFunction = async (whenIso: string) => {
    const { data, error } = await supabase.functions.invoke("book-appointment", {
      body: { doctorId: doctor.id, scheduledAt: whenIso, reason, mode: "book", visitType, consent: consentPayload(consent) },
    });
    if (!error) return data as any;
    let payload: any = null;
    try { payload = await error.context.json(); } catch { /* ignore */ }
    const enriched = new Error(payload?.error || payload?.message || error.message || "Booking failed") as Error & {
      stage?: string; code?: string; details?: string; hint?: string; status?: number; payload?: any;
    };
    enriched.stage = payload?.stage;
    enriched.code = payload?.code;
    enriched.details = payload?.details;
    enriched.hint = payload?.hint;
    enriched.status = error.context?.status;
    enriched.payload = payload;
    throw enriched;
  };

  const confirmBooking = async (slotIso: string) => {
    setErrorInfo(null);
    if (!user) { toast.error("Please sign in to book"); return; }
    if (!slotIso) { toast.error("Pick a time slot"); return; }
    if (!isConsentComplete(consent)) { toast.error("Please tick the consent boxes to confirm your booking"); return; }
    setBusy(true);
    let stage = "book appointment";
    analytics.bookingStarted({
      doctor_id: doctor.id,
      doctor_name: (doctor as any)?.full_name,
      specialty: (doctor as any)?.specialty,
      visit_type: visitType,
      scheduled_at: slotIso,
    });
    try {
      const result = await callBookingFunction(slotIso);
      // Consent is normally recorded server-side by book-appointment. If the
      // patient_consents table is not applied yet, keep a local record
      // instead — never block a completed booking over consent storage.
      const newApptId = (result as any)?.appointmentId ?? (result as any)?.appointment?.id ?? null;
      if (!(result as any)?.consentRecorded) {
        void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "telemedicine", guardianDeclaration: consent.guardian });
        void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "privacy_data", guardianDeclaration: consent.guardian });
      }
      if (consent.marketing) {
        void recordConsent({ userId: user.id, appointmentId: newApptId, consentType: "marketing", guardianDeclaration: consent.guardian });
      }
      sessionStorage.removeItem("ic_quick_consult");
      analytics.bookingCompleted({
        doctor_id: doctor.id,
        doctor_name: (doctor as any)?.full_name,
        specialty: (doctor as any)?.specialty,
        visit_type: visitType,
        scheduled_at: slotIso,
        appointment_id: (result as any)?.appointmentId,
        auto_confirm: !!autoConfirm,
      });
      toast.success("Appointment requested — awaiting doctor confirmation");
      window.dispatchEvent(new CustomEvent("ic:appointment-booked", { detail: { slotIso, autoConfirm: !!autoConfirm } }));
      onDone();
      const newId = (result as any)?.appointmentId ?? (result as any)?.appointment?.id;
      if (newId) navigate(`/booking-confirmed/${newId}`);
    } catch (err: any) {
      stage = err?.stage || stage;
      setErrorInfo({
        stage,
        message: err?.message || String(err) || "Unknown error",
        code: err?.code, details: err?.details, hint: err?.hint,
      });
      analytics.bookingFailed({
        doctor_id: doctor.id,
        visit_type: visitType,
        stage,
        error_code: err?.code,
        error_message: err?.message,
      });
      toast.error(err?.message || "Could not request appointment.");
    } finally {
      setBusy(false);
    }
  };

  // Booking may ONLY happen from the final review step, via an explicit click on "Confirm booking".
  // Implicit form submits (Enter key in the date field / reason box, mobile keyboard "Go") are ignored.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step !== 3) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    if (!submitter || submitter.getAttribute("data-confirm-booking") !== "true") return;
    void confirmBooking(selectedSlot);
  };

  const blockImplicitSubmit = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const target = e.target as HTMLElement;
    if (e.key === "Enter" && target.tagName !== "TEXTAREA" && target.tagName !== "BUTTON") {
      e.preventDefault();
    }
  };


  // Preset slots only pre-select the time — the patient must always review and confirm.


  const availableSlots = slots.filter((s) => s.available);

  // Build 7 upcoming day pills starting from today.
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

  const grouped = {
    morning: availableSlots.filter((s) => new Date(s.time).getHours() < 12),
    afternoon: availableSlots.filter((s) => { const h = new Date(s.time).getHours(); return h >= 12 && h < 17; }),
    evening: availableSlots.filter((s) => new Date(s.time).getHours() >= 17),
  };

  const reasonChips = ["Fever", "Cough & cold", "Follow-up", "Skin issue", "Headache", "Stomach pain", "General check-up"];

  const selectedSlotLabel = selectedSlot ? format(new Date(selectedSlot), "EEE, MMM d · h:mm a") : null;

  const fee = Number(doctor.consultation_fee || 0);

  return (
    <DialogContent className="max-w-2xl max-h-[92vh] p-0 overflow-hidden flex flex-col">
      <DialogHeader className="px-6 pt-6 pb-2 space-y-2">
        <DialogTitle>Book with {drName(doctor.profile?.full_name)}</DialogTitle>
        <div className="flex items-center gap-2 text-xs">
          {[{ n: 1, label: "Appointment" }, { n: 2, label: "Payment" }, { n: 3, label: "Review" }].map((s, i) => (
            <div key={s.n} className="flex items-center gap-2">
              {i > 0 && <div className="w-6 h-px bg-border" />}
              <div className={`flex items-center gap-1.5 ${step === s.n ? "text-primary font-medium" : "text-muted-foreground"}`}>
                <span className={`w-5 h-5 grid place-items-center rounded-full border text-[11px] ${step === s.n ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{s.n}</span>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </DialogHeader>
      <form onSubmit={submit} onKeyDown={blockImplicitSubmit} className="flex flex-col flex-1 min-h-0">
        <div className={step === 1 ? "flex-1 overflow-y-auto px-6 pb-4 space-y-5" : "hidden"}>

          <div className="space-y-2">
            <Label>Visit type</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisitType("online")}
                className={`flex items-center gap-2 rounded-lg border p-3 text-sm text-left transition-colors ${visitType === "online" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary"}`}
              >
                <Video className="w-4 h-4 text-primary" />
                <div>
                  <div className="font-medium">Online video</div>
                  <div className="text-xs text-muted-foreground">Consult from home</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setVisitType("clinic")}
                disabled={!doctor.address && !doctor.clinic_map_url && !doctor.clinic_visit_hours}
                className={`flex items-center gap-2 rounded-lg border p-3 text-sm text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${visitType === "clinic" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary"}`}
              >
                <Building2 className="w-4 h-4 text-primary" />
                <div>
                  <div className="font-medium">Clinic visit</div>
                  <div className="text-xs text-muted-foreground">In person</div>
                </div>
              </button>
            </div>
            {visitType === "clinic" && (doctor.address || doctor.clinic_visit_hours || doctor.clinic_map_url) && (
              <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1.5 mt-1">
                {doctor.address && (
                  <div className="flex items-start gap-2"><MapPin className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />{doctor.address}</div>
                )}
                {doctor.clinic_visit_hours && (
                  <div className="flex items-start gap-2"><Clock className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />{doctor.clinic_visit_hours}</div>
                )}
                {doctor.clinic_map_url && (
                  <a href={doctor.clinic_map_url} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline inline-block">Open in Google Maps →</a>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Pick a day</Label>
              <Input
                type="date"
                className="h-7 w-auto text-xs px-2"
                min={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Choose another date"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
              {dayPills.map((p) => {
                const active = date === p.iso;
                return (
                  <button
                    key={p.iso}
                    type="button"
                    onClick={() => setDate(p.iso)}
                    className={`shrink-0 snap-start flex flex-col items-center justify-center rounded-xl border px-3 py-2 min-w-[64px] transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-secondary"}`}
                  >
                    <span className="text-[10px] uppercase tracking-wide opacity-80">{p.weekday}</span>
                    <span className="text-base font-semibold leading-none mt-0.5">{p.day}</span>
                    <span className="text-[10px] opacity-80 mt-0.5">{p.month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Available time slots</Label>
            {slotsLoading ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-9 rounded-md bg-muted animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground text-center">
                Doctor isn't available on this date. Pick another day above.
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground text-center">
                All slots are booked for this date. Try another day.
              </div>
            ) : (
              <div className="space-y-3">
                {(["morning", "afternoon", "evening"] as const).map((part) => {
                  const list = grouped[part];
                  if (list.length === 0) return null;
                  const label = part === "morning" ? "Morning" : part === "afternoon" ? "Afternoon" : "Evening";
                  return (
                    <div key={part}>
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">{label}</div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {list.map((s) => {
                          const t = new Date(s.time);
                          const isSelected = selectedSlot === s.time;
                          return (
                            <button
                              key={s.time}
                              type="button"
                              onClick={() => setSelectedSlot(s.time)}
                              className={
                                "px-2 py-2 rounded-md border text-sm transition-colors " +
                                (isSelected
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                  : "border-border bg-background hover:border-primary hover:bg-primary/5")
                              }
                            >
                              {format(t, "h:mm a")}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for visit <span className="text-xs font-normal text-muted-foreground">(optional)</span></Label>
            <div className="flex flex-wrap gap-1.5">
              {reasonChips.map((c) => {
                const active = reason.toLowerCase().includes(c.toLowerCase());
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setReason((r) => active ? r.replace(new RegExp(`(^|, )${c}(, |$)`, "i"), "").replace(/^, |, $/g, "") : (r ? `${r}, ${c}` : c))}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-secondary"}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <Textarea
              id="reason" rows={2} maxLength={500}
              placeholder="Add a few details so the doctor can prepare…"
              value={reason} onChange={(e) => setReason(e.target.value)}
            />
            <EmergencyReasonWarning reason={reason} />
          </div>

        </div>

        {step === 2 && (
          <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-4">
            <div className="space-y-2">
              <Label>Payment</Label>
              <button
                type="button"
                onClick={() => setPayMethod("clinic")}
                className={`w-full flex items-start gap-3 rounded-lg border p-3 text-left text-sm transition-colors ${payMethod === "clinic" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary"}`}
              >
                <Building2 className="w-4 h-4 text-primary mt-0.5" />
                <div>
                  <div className="font-medium">Pay at the time of consultation</div>
                  <div className="text-xs text-muted-foreground">Cash, UPI or card — directly to the doctor</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setPayMethod("upi")}
                className={`w-full flex items-start gap-3 rounded-lg border p-3 text-left text-sm transition-colors ${payMethod === "upi" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary"}`}
              >
                <FileText className="w-4 h-4 text-primary mt-0.5" />
                <div>
                  <div className="font-medium">Pay online after confirmation</div>
                  <div className="text-xs text-muted-foreground">The doctor shares payment details in chat once your slot is confirmed</div>
                </div>
              </button>
              <div className="flex justify-between gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
                <span className="font-medium">Consultation fee</span>
                <span className="font-semibold">₹{fee.toLocaleString("en-IN")}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                No money is charged now. Your appointment is only requested — the doctor confirms it first.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold">Review your booking</h3>
              <p className="text-xs text-muted-foreground">Please check the details below before you confirm.</p>
            </div>

            <div className="rounded-xl border divide-y text-sm">
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Doctor</span>
                <span className="font-medium text-right">{drName(doctor.profile?.full_name)}</span>
              </div>
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium text-right">{selectedSlot ? format(new Date(selectedSlot), "EEEE, d MMMM yyyy") : "—"}</span>
              </div>
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Time</span>
                <span className="font-medium text-right">{selectedSlot ? format(new Date(selectedSlot), "h:mm a") : "—"}</span>
              </div>
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Visit type</span>
                <span className="font-medium text-right">{visitType === "online" ? "Online video consultation" : "Clinic visit"}</span>
              </div>
              {visitType === "clinic" && doctor.address && (
                <div className="flex justify-between gap-3 p-3">
                  <span className="text-muted-foreground">Clinic</span>
                  <span className="font-medium text-right max-w-[60%]">{doctor.address}</span>
                </div>
              )}
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Reason for visit</span>
                <span className={`text-right max-w-[60%] ${reason.trim() ? "font-medium" : "text-muted-foreground"}`}>{reason.trim() || "Not specified"}</span>
              </div>
              <div className="flex justify-between gap-3 p-3">
                <span className="text-muted-foreground">Payment</span>
                <span className="font-medium text-right">{payMethod === "clinic" ? "Pay at consultation" : "Pay online after confirmation"}</span>
              </div>
              <div className="flex justify-between gap-3 p-3 text-base">
                <span className="font-medium">Consultation fee</span>
                <span className="font-semibold">₹{fee.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="soft" size="sm" className="rounded-full" onClick={() => setStep(1)} disabled={busy}>
                Change date, time or reason
              </Button>
              <Button type="button" variant="soft" size="sm" className="rounded-full" onClick={() => setStep(2)} disabled={busy}>
                Change payment
              </Button>
            </div>

            <EmergencyReasonWarning reason={reason} />
            <NotForEmergenciesNote />
            <ConsentGate value={consent} onChange={setConsent} idPrefix="book-consent" />

            <p className="text-xs text-muted-foreground">
              No money is charged now. Your appointment is only requested — the doctor confirms it first.
            </p>
          </div>
        )}


        {errorInfo && (
          <div className="mx-6 mb-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive space-y-1">
            <div className="font-semibold">Booking failed at: {errorInfo.stage}</div>
            <div><span className="font-medium">Message:</span> {errorInfo.message}</div>
            {errorInfo.code && <div><span className="font-medium">Code:</span> {errorInfo.code}</div>}
            {errorInfo.details && <div><span className="font-medium">Details:</span> {errorInfo.details}</div>}
            {errorInfo.hint && <div><span className="font-medium">Hint:</span> {errorInfo.hint}</div>}
          </div>
        )}

        <div className="border-t bg-background/95 backdrop-blur px-6 py-3 flex items-center justify-between gap-3">
          <div className="text-xs min-w-0">
            {selectedSlotLabel ? (
              <>
                <div className="text-muted-foreground">{step === 1 ? "Selected" : "Fee ₹" + fee.toLocaleString("en-IN")}</div>
                <div className="font-medium truncate">{selectedSlotLabel}</div>
              </>
            ) : (
              <span className="text-muted-foreground">Pick a time slot to continue</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button type="button" variant="soft" size="lg" className="rounded-full" onClick={() => setStep((s) => (s === 3 ? 2 : 1))} disabled={busy}>
                Back
              </Button>
            )}
            {step === 1 && (
              <Button
                type="button"
                variant="hero"
                size="lg"
                className="rounded-full"
                disabled={!selectedSlot}
                onClick={() => { setErrorInfo(null); setStep(2); }}
              >
                Continue
              </Button>
            )}
            {step === 2 && (
              <Button
                type="button"
                variant="hero"
                size="lg"
                className="rounded-full"
                disabled={!selectedSlot}
                onClick={() => { setErrorInfo(null); setStep(3); }}
              >
                Review booking
              </Button>
            )}
            {step === 3 && (
              <Button type="submit" data-confirm-booking="true" variant="hero" size="lg" className="rounded-full" disabled={busy || !selectedSlot || !isConsentComplete(consent)}>
                {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Booking…</> : "Confirm booking"}
              </Button>
            )}
          </div>
        </div>


      </form>
    </DialogContent>
  );
};

const AppointmentsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [view, setView] = useState<"upcoming" | "past">("upcoming");


  const load = async (pid?: string) => {
    const id = pid ?? patientId;
    if (!id) return;
    const { data: appts, error } = await supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", id)
      .order("scheduled_at", { ascending: false });
    if (error) {
      console.error("load appointments error", error);
      setItems([]);
      return;
    }
    const rows = appts ?? [];
    const doctorIds = Array.from(new Set(rows.map((r: any) => r.doctor_id).filter(Boolean)));
    let doctorMap = new Map<string, { specialty: string | null; user_id: string; whatsapp_phone: string | null }>();
    let profileMap = new Map<string, { full_name: string | null; phone: string | null }>();
    if (doctorIds.length) {
      const { data: docs } = await supabase
        .from("doctors")
        .select("id, specialty, user_id")
        .in("id", doctorIds);
      // WhatsApp via RPC, only for doctors with a confirmed/completed visit.
      const contactIds = Array.from(new Set(rows.filter((r: any) => ["confirmed", "completed"].includes(r.status)).map((r: any) => r.doctor_id).filter(Boolean)));
      const contacts = await fetchDoctorContacts(contactIds);
      (docs ?? []).forEach((d: any) => doctorMap.set(d.id, { specialty: d.specialty, user_id: d.user_id, whatsapp_phone: contacts.get(d.id)?.whatsapp_phone ?? null }));
      const userIds = Array.from(new Set((docs ?? []).map((d: any) => d.user_id).filter(Boolean)));
      if (userIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, full_name, phone")
          .in("user_id", userIds);
        (profs ?? []).forEach((p: any) => profileMap.set(p.user_id, { full_name: p.full_name, phone: p.phone ?? null }));
      }
    }
    const merged = rows.map((r: any) => {
      const d = doctorMap.get(r.doctor_id);
      const prof = d ? profileMap.get(d.user_id) : undefined;
      return { ...r, doctor: d ? { specialty: d.specialty, whatsapp_phone: d.whatsapp_phone, profile: { full_name: prof?.full_name ?? null, phone: prof?.phone ?? null } } : null };
    });

    setItems(merged);
  };

  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat) { setLoading(false); return; }
      setPatientId(pat.id);
      await load(pat.id);
      setLoading(false);
    })();
  }, [user]);

  // Realtime: refresh on any appointment change for this patient
  useEffect(() => {
    if (!patientId) return;
    const ch = supabase
      .channel(`appts-patient-${patientId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `patient_id=eq.${patientId}` },
        () => load(patientId),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [patientId]);

  // Instant refresh after a booking is confirmed (works even before realtime arrives).
  useEffect(() => {
    const handler = () => { if (patientId) void load(patientId); };
    window.addEventListener("ic:appointment-booked", handler);
    return () => window.removeEventListener("ic:appointment-booked", handler);
  }, [patientId]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const now = today.getTime();
  const isUpcoming = (a: any) =>
    a.status !== "cancelled" && a.status !== "completed" && new Date(a.scheduled_at).getTime() >= now;
  const upcoming = items.filter(isUpcoming).sort(
    (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
  );
  const past = items.filter((a) => !isUpcoming(a));
  const list = view === "upcoming" ? upcoming : past;

  return (
    <div className="space-y-3">
      <PatientTokenTracker patientId={patientId} />

      <div className="inline-flex rounded-full bg-muted p-1">
        {(["upcoming", "past"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-smooth ${
              view === v ? "bg-background shadow-soft text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {v === "upcoming" ? "Upcoming" : "Past"} ({v === "upcoming" ? upcoming.length : past.length})
          </button>
        ))}
      </div>

      {list.length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">
          {view === "upcoming" ? (
            <>No upcoming appointments. <Link to="/patient/doctors" className="text-primary hover:underline">Find a doctor</Link>.</>
          ) : (
            <>No past appointments yet.</>
          )}
        </Card>
      )}
      {list.map((a) => <PatientApptCard key={a.id} a={a} />)}
    </div>
  );
};


const PatientApptCard = ({ a }: { a: any }) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const canChat = a.status === "confirmed" || a.status === "completed";
  const { count: unread, markSeen } = useUnreadMessages(a.id, canChat);

  // Deep-link: ?chat=<appointmentId> opens this card's chat directly.
  useEffect(() => {
    if (canChat && searchParams.get("chat") === a.id) {
      setChatOpen(true);
    }
  }, [searchParams, canChat, a.id]);

  const handleChatOpenChange = (o: boolean) => {
    setChatOpen(o);
    if (o) markSeen();
    if (!o && searchParams.get("chat") === a.id) {
      searchParams.delete("chat");
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold">{drName(a.doctor?.profile?.full_name)}</span>
            {a.status === "pending" && <Badge variant="secondary">Awaiting confirmation</Badge>}
            {a.status === "confirmed" && <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>}
            {a.status === "completed" && <Badge variant="outline">Completed</Badge>}
            {a.status === "cancelled" && <Badge variant="destructive">Cancelled</Badge>}
            {a.visit_type === "clinic" ? (
              <Badge variant="outline" className="gap-1"><Building2 className="w-3 h-3" /> Clinic</Badge>
            ) : (
              <Badge variant="outline" className="gap-1"><Video className="w-3 h-3" /> Online</Badge>
            )}
          </div>
          {a.doctor?.specialty && <div className="text-xs text-muted-foreground">{a.doctor.specialty}</div>}
          <div className="text-sm text-muted-foreground mt-1">
            <Calendar className="w-3.5 h-3.5 inline mr-1" /> {format(new Date(a.scheduled_at), "MMM d, yyyy 'at' h:mm a")}
          </div>
          {a.reason && <div className="text-sm mt-2">{a.reason}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          {canChat && (
            <Button size="sm" variant="outline" onClick={() => handleChatOpenChange(true)} className="relative">
              <MessageCircle className="w-4 h-4" /> Chat
              {unread > 0 && (
                <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Button>
          )}
          {a.status === "confirmed" && a.visit_type !== "clinic" && (
            <Link to={`/consult/${a.id}`}>
              <Button size="sm" variant="hero">
                <Video className="w-4 h-4" /> Join Video Call
              </Button>
            </Link>
          )}

        </div>
      </div>
      {canChat && (
        <AppointmentChat
          open={chatOpen}
          onOpenChange={handleChatOpenChange}
          appointmentId={a.id}
          counterpartName={`${drName(a.doctor?.profile?.full_name ?? "Doctor")}`}
        />
      )}
    </Card>
  );
};

const PrescriptionsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [patientName, setPatientName] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data: myProfile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      setPatientName(myProfile?.full_name ?? null);
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat) { setLoading(false); return; }

      const { data: rxs } = await supabase
        .from("prescriptions")
        .select("*")
        .eq("patient_id", pat.id)
        .order("issued_at", { ascending: false });
      const rows = rxs ?? [];
      const doctorIds = Array.from(new Set(rows.map((r: any) => r.doctor_id).filter(Boolean)));
      const doctorMap = new Map<string, any>();
      const profileMap = new Map<string, any>();
      if (doctorIds.length) {
        const { data: docs } = await supabase.from("doctors").select("id, specialty, user_id").in("id", doctorIds);
        const contacts = await fetchDoctorContacts(doctorIds);
        (docs ?? []).forEach((d: any) => doctorMap.set(d.id, { ...d, whatsapp_phone: contacts.get(d.id)?.whatsapp_phone ?? null }));
        const userIds = Array.from(new Set((docs ?? []).map((d: any) => d.user_id).filter(Boolean)));
        if (userIds.length) {
          const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
          (profs ?? []).forEach((p: any) => profileMap.set(p.user_id, p));
        }
      }
      const merged = rows.map((r: any) => {
        const d = doctorMap.get(r.doctor_id);
        const prof = d ? profileMap.get(d.user_id) : null;
        return { ...r, doctor: d ? { specialty: d.specialty, whatsapp_phone: d.whatsapp_phone, profile: { full_name: prof?.full_name ?? null } } : null };
      });
      setItems(merged);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-3">
      {items.length === 0 && <Card className="p-8 text-center text-muted-foreground">No prescriptions yet.</Card>}
      {items.map((rx) => (
        <Card key={rx.id} className="p-6">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <span className="font-semibold">{drName(rx.doctor?.profile?.full_name)}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Issued {format(new Date(rx.issued_at), "MMM d, yyyy")}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadPrescriptionPdf({
                    id: rx.id,
                    issued_at: rx.issued_at,
                    diagnosis: rx.diagnosis,
                    notes: rx.notes,
                    medications: rx.medications,
                    doctorName: rx.doctor?.profile?.full_name ?? null,
                    doctorSpecialty: rx.doctor?.specialty ?? null,
                    patientName,
                  })
                }
              >
                <Download className="w-4 h-4" /> PDF
              </Button>
              <Button
                type="button"
                size="sm"
                variant="hero"
                onClick={async () => {
                  try {
                    const res = await sharePrescriptionPdf({
                      id: rx.id,
                      issued_at: rx.issued_at,
                      diagnosis: rx.diagnosis,
                      notes: rx.notes,
                      medications: rx.medications,
                      doctorName: rx.doctor?.profile?.full_name ?? null,
                      doctorSpecialty: rx.doctor?.specialty ?? null,
                      patientName,
                    });
                    if (res === "downloaded") toast.success("PDF downloaded — you can share it from your files");
                  } catch { /* share sheet dismissed */ }
                }}
              >
                <Share2 className="w-4 h-4" /> Share
              </Button>
            </div>
          </div>

          {rx.diagnosis && (
            <div className="mb-3">
              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Diagnosis</div>
              <div className="text-sm">{rx.diagnosis}</div>
            </div>
          )}
          {Array.isArray(rx.medications) && rx.medications.length > 0 && (
            <div className="mb-3">
              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Medications</div>
              <div className="space-y-1.5">
                {rx.medications.map((m: any, i: number) => (
                  <div key={i} className="text-sm p-2 bg-muted rounded-md">
                    <div className="flex flex-wrap gap-x-3">
                      <span className="font-medium">{m.name}</span>
                      {m.dosage && <span className="text-muted-foreground">{m.dosage}</span>}
                      {m.frequency && <span className="text-muted-foreground">{m.frequency}</span>}
                      {m.duration && <span className="text-muted-foreground">· {m.duration}</span>}
                    </div>
                    {m.instructions && (
                      <div className="text-xs text-muted-foreground mt-1">{m.instructions}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {rx.notes && (
            <div className="mb-3">
              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Notes</div>
              <div className="text-sm">{rx.notes}</div>
            </div>
          )}
          {rx.attachment_url && <PrescriptionAttachment path={rx.attachment_url} />}
        </Card>
      ))}
    </div>
  );
};

const PrescriptionAttachment = ({ path }: { path: string }) => {
  const open = async () => {
    const { data, error } = await supabase.storage
      .from("prescriptions")
      .createSignedUrl(path, 60 * 5);
    if (error || !data?.signedUrl) {
      toast.error(error?.message ?? "Could not open file");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };
  return (
    <Button type="button" size="sm" variant="outline" onClick={open}>
      <FileText className="w-4 h-4" /> View attached prescription
    </Button>
  );
};

const Patient = () => {
  const nav = [
    { to: "/patient", label: "Appointments" },
    { to: "/patient/symptoms", label: "Symptom helper" },
    { to: "/patient/doctors", label: "Find a doctor" },
    { to: "/patient/prescriptions", label: "Prescriptions" },
    { to: "/patient/records", label: "My records" },
    { to: "/patient/profile", label: "Profile" },
  ];
  useEffect(() => {
    import("@/lib/seo").then(({ applySeo }) =>
      applySeo({
        title: "My health dashboard — InstantClinic",
        description:
          "View upcoming consultations, prescriptions and medical records, and book doctors from your InstantClinic patient dashboard.",
        canonical: "https://www.instantclinic.online/patient",
        robots: "noindex, nofollow",
      })
    );
  }, []);
  return (
    <DashboardShell nav={nav} title="My health">
      <Routes>
        <Route index element={<><AppointmentsTab /><PatientHospitalAppointments /></>} />
        <Route path="symptoms" element={<SymptomAssistant />} />
        <Route path="doctors" element={<DoctorsTab />} />
        <Route path="prescriptions" element={<PrescriptionsTab />} />
        <Route path="records" element={<RecordsTab />} />
        <Route path="profile" element={<ProfileTab />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    </DashboardShell>
  );
};

export default Patient;
