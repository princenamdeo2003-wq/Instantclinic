import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { buildSlots, nextDays, type ManualHour } from "@/lib/manualSlots";
import { cn } from "@/lib/utils";
import { ConsentGate, EmergencyReasonWarning, NotForEmergenciesNote } from "@/components/ConsentGate";
import { EMPTY_CONSENT, isConsentComplete, recordConsent, type ConsentState } from "@/lib/consent";

type Props = {
  submissionId: string;
  hospitalId: string;
  doctorName: string;
  slotMinutes: number;
};

const ManualDoctorBookDialog = ({ submissionId, hospitalId, doctorName, slotMinutes }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hours, setHours] = useState<ManualHour[]>([]);
  const [taken, setTaken] = useState<string[]>([]);
  const [dayIndex, setDayIndex] = useState(0);
  const [slotIso, setSlotIso] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT);

  const days = useMemo(() => nextDays(7), []);

  const load = async () => {
    setLoading(true);
    const from = new Date(); from.setHours(0, 0, 0, 0);
    const to = new Date(from); to.setDate(to.getDate() + 8);
    const [{ data: h }, { data: appts }] = await Promise.all([
      supabase.from("hospital_doctor_hours").select("id, day_of_week, start_time, end_time").eq("submission_id", submissionId),
      supabase
        .from("hospital_appointments")
        .select("scheduled_at, status")
        .eq("submission_id", submissionId)
        .gte("scheduled_at", from.toISOString())
        .lt("scheduled_at", to.toISOString()),
    ]);
    setHours((h ?? []) as ManualHour[]);
    setTaken((appts ?? []).filter((a: any) => a.status !== "cancelled").map((a: any) => a.scheduled_at));
    setLoading(false);
  };

  useEffect(() => { if (open) load(); /* eslint-disable-next-line */ }, [open]);

  const slots = useMemo(
    () => buildSlots(days[dayIndex], hours, slotMinutes, taken),
    [days, dayIndex, hours, slotMinutes, taken]
  );

  const book = async () => {
    if (!slotIso) return toast.error("Pick a time slot");
    if (!isConsentComplete(consent)) return toast.error("Please tick the consent boxes to confirm your booking");
    setSaving(true);
    const { error } = await supabase.from("hospital_appointments").insert({
      submission_id: submissionId,
      hospital_id: hospitalId,
      patient_user_id: user!.id,
      scheduled_at: slotIso,
      reason: reason.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "That slot was just booked — pick another." : error.message);
      load();
      return;
    }
    // Record consent (hospital appointments have no appointments-row id, so
    // appointment_id stays null). Graceful: local fallback, never blocks.
    void recordConsent({ userId: user!.id, consentType: "telemedicine", guardianDeclaration: consent.guardian });
    void recordConsent({ userId: user!.id, consentType: "privacy_data", guardianDeclaration: consent.guardian });
    if (consent.marketing) {
      void recordConsent({ userId: user!.id, consentType: "marketing", guardianDeclaration: consent.guardian });
    }
    toast.success("Appointment requested — the facility will confirm shortly");
    setOpen(false);
    setSlotIso(null);
    setReason("");
    setConsent(EMPTY_CONSENT);
  };

  if (!user) {
    return (
      <Button size="sm" variant="soft" onClick={() => navigate(`/auth?next=${encodeURIComponent(window.location.pathname)}`)}>
        <CalendarClock className="w-4 h-4" /> Book
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="hero"><CalendarClock className="w-4 h-4" /> Book</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book with {drName(doctorName)}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="grid place-items-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : !hours.length ? (
          <p className="text-sm text-muted-foreground py-6">
            This doctor hasn't published visiting hours yet. Please contact the facility directly.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {days.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setDayIndex(i); setSlotIso(null); }}
                  className={cn(
                    "shrink-0 rounded-xl border px-3 py-2 text-center transition-smooth",
                    i === dayIndex ? "border-primary bg-primary/10 text-primary" : "border-border/60 hover:bg-secondary"
                  )}
                >
                  <div className="text-[11px] uppercase tracking-wide">{d.toLocaleDateString([], { weekday: "short" })}</div>
                  <div className="text-sm font-medium">{d.getDate()}</div>
                </button>
              ))}
            </div>

            <div>
              <Label className="mb-2 block">Available times</Label>
              {slots.length ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto">
                  {slots.map((s) => (
                    <button
                      key={s.iso}
                      type="button"
                      disabled={s.taken}
                      onClick={() => setSlotIso(s.iso)}
                      className={cn(
                        "rounded-lg border px-2 py-2 text-sm transition-smooth",
                        s.taken && "opacity-40 line-through cursor-not-allowed",
                        slotIso === s.iso ? "border-primary bg-primary/10 text-primary" : "border-border/60 hover:bg-secondary"
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No slots on this day.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="mb-reason">Reason for visit (optional)</Label>
              <Textarea id="mb-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              <EmergencyReasonWarning reason={reason} />
            </div>

            <NotForEmergenciesNote />
            <ConsentGate value={consent} onChange={setConsent} idPrefix="manual-consent" />

            <Button variant="hero" className="w-full" onClick={book} disabled={saving || !slotIso || !isConsentComplete(consent)}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />} Request appointment
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ManualDoctorBookDialog;
