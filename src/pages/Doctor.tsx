import { useEffect, useMemo, useState } from "react";
import { Routes, Route, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { DashboardShell } from "@/components/DashboardShell";
import { DoctorTokenQueue } from "@/components/TokenQueue";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import {
  Loader2, Video, FileText, CheckCircle2, Clock, Copy, X, Upload,
  Trash2, Plus, Paperclip, Download, FolderOpen, MessageCircle,
} from "lucide-react";
import { AppointmentChat } from "@/components/AppointmentChat";
import { toast } from "sonner";
import { generateJitsiLink, roomNameFromLink } from "@/lib/jitsi";
import { format, isAfter, isBefore } from "date-fns";
import { DoctorShareCard } from "@/components/DoctorShareCard";
import { DoctorPhotoUpload } from "@/components/DoctorPhotoUpload";
import { PaymentQRUpload } from "@/components/PaymentQRUpload";
import { DoctorAvailability } from "@/components/DoctorAvailability";
import { PatientRecordsViewer } from "@/components/PatientRecordsViewer";

type DoctorRow = {
  id: string; user_id: string; registration_no: string; qualifications: string;
  specialty: string | null; address: string | null; bio: string | null;
  consultation_fee: number | null; status: "pending" | "approved" | "suspended";
  photo_url: string | null;
  upi_id: string | null;
  payment_qr_url: string | null;
  slot_minutes: number | null;
  clinic_map_url: string | null;
  clinic_visit_hours: string | null;
  experience_years: number | null;
  mci_verified: boolean;
  instagram_url: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
};

const AvailabilityTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState<{ id: string; slot_minutes: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("doctors").select("id, slot_minutes").eq("user_id", user.id).maybeSingle();
      if (data) setDoctor({ id: data.id, slot_minutes: data.slot_minutes ?? 30 });
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;
  if (!doctor) return <Card className="p-8 text-muted-foreground">Complete your profile first.</Card>;

  return (
    <DoctorAvailability
      doctorId={doctor.id}
      slotMinutes={doctor.slot_minutes}
      onSlotChanged={(m) => setDoctor((d) => (d ? { ...d, slot_minutes: m } : d))}
    />
  );
};

const ProfileTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [doctor, setDoctor] = useState<DoctorRow | null>(null);
  const [profile, setProfile] = useState<{ full_name: string; phone: string }>({ full_name: "", phone: "" });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: d }, { data: p }] = await Promise.all([
        supabase.from("doctors").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("profiles").select("full_name, phone").eq("user_id", user.id).maybeSingle(),
      ]);
      if (d) {
        const { data: pay } = await supabase
          .from("doctor_payment_methods")
          .select("upi_id, payment_qr_url")
          .eq("doctor_id", d.id)
          .maybeSingle();
        setDoctor({
          ...(d as any),
          upi_id: pay?.upi_id ?? null,
          payment_qr_url: pay?.payment_qr_url ?? null,
        } as DoctorRow);
      }
      if (p) setProfile({ full_name: p.full_name ?? "", phone: p.phone ?? "" });
      setLoading(false);
    })();
  }, [user]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const fd = new FormData(e.currentTarget);
    const upiId = String(fd.get("upi_id") || "").trim() || null;
    const payload = {
      registration_no: String(fd.get("registration_no") || "").trim(),
      qualifications: String(fd.get("qualifications") || "").trim(),
      specialty: String(fd.get("specialty") || "").trim() || null,
      address: String(fd.get("address") || "").trim() || null,
      bio: String(fd.get("bio") || "").trim() || null,
      consultation_fee: Number(fd.get("consultation_fee") || 0),
      clinic_map_url: String(fd.get("clinic_map_url") || "").trim() || null,
      clinic_visit_hours: String(fd.get("clinic_visit_hours") || "").trim() || null,
      experience_years: fd.get("experience_years") ? Number(fd.get("experience_years")) : null,
      instagram_url: String(fd.get("instagram_url") || "").trim() || null,
      facebook_url: String(fd.get("facebook_url") || "").trim() || null,
      youtube_url: String(fd.get("youtube_url") || "").trim() || null,
    };
    if (payload.clinic_map_url && !/^https?:\/\//i.test(payload.clinic_map_url)) {
      return toast.error("Clinic map link must start with http(s)://");
    }
    for (const [label, value] of [
      ["Instagram", payload.instagram_url],
      ["Facebook", payload.facebook_url],
      ["YouTube", payload.youtube_url],
    ] as const) {
      if (value && !/^https?:\/\//i.test(value)) {
        return toast.error(`${label} link must start with http(s)://`);
      }
    }
    if (upiId && !/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/.test(upiId)) {
      return toast.error("Enter a valid UPI ID like name@bank");
    }
    if (!payload.registration_no || !payload.qualifications) {
      return toast.error("Registration number and qualifications are required");
    }
    setSaving(true);
    const profilePayload = {
      full_name: String(fd.get("full_name") || "").trim(),
      phone: String(fd.get("phone") || "").trim() || null,
    };
    await supabase.from("profiles").update(profilePayload).eq("user_id", user.id);

    let docId = doctor?.id ?? null;
    if (doctor) {
      const { error } = await supabase.from("doctors").update(payload).eq("user_id", user.id);
      if (error) toast.error(error.message);
      else toast.success("Profile updated");
    } else {
      const { data, error } = await supabase.from("doctors").insert({ user_id: user.id, ...payload }).select().maybeSingle();
      if (error) toast.error(error.message);
      else if (data) {
        docId = (data as any).id;
        setDoctor({ ...(data as any), upi_id: upiId, payment_qr_url: null } as DoctorRow);
        toast.success("Profile created — pending admin approval");
      }
    }

    if (docId) {
      const { error: payErr } = await supabase
        .from("doctor_payment_methods")
        .upsert({ doctor_id: docId, upi_id: upiId }, { onConflict: "doctor_id" });
      if (payErr) toast.error(payErr.message);
      else setDoctor((d) => (d ? { ...d, upi_id: upiId } : d));
    }
    setSaving(false);
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card className="p-6 lg:p-8">
          <form onSubmit={save} className="space-y-5">
            <DoctorPhotoUpload
              userId={user!.id}
              doctorId={doctor?.id ?? null}
              photoUrl={doctor?.photo_url ?? null}
              onChange={(url) => setDoctor((d) => (d ? { ...d, photo_url: url } : d))}
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" name="full_name" defaultValue={profile.full_name} required maxLength={100} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={profile.phone} maxLength={30} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="registration_no">Medical registration no.</Label>
                <Input id="registration_no" name="registration_no" defaultValue={doctor?.registration_no} required maxLength={50} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialty">Specialty</Label>
                <Input id="specialty" name="specialty" defaultValue={doctor?.specialty ?? ""} placeholder="e.g. Cardiology" maxLength={100} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="qualifications">Qualifications</Label>
              <Input id="qualifications" name="qualifications" defaultValue={doctor?.qualifications} required placeholder="MBBS, MD" maxLength={200} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="experience_years">Experience (years)</Label>
                <Input id="experience_years" name="experience_years" type="number" min="0" max="80" defaultValue={doctor?.experience_years ?? ""} />
              </div>
              {doctor?.mci_verified && (
                <div className="flex items-center gap-3 pt-7 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium">MCI verified</span>
                  <span>(set by admin)</span>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Clinic address</Label>
              <Textarea id="address" name="address" defaultValue={doctor?.address ?? ""} rows={2} maxLength={500} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="clinic_map_url">Google Maps link</Label>
                <Input id="clinic_map_url" name="clinic_map_url" type="url" defaultValue={doctor?.clinic_map_url ?? ""} placeholder="https://maps.google.com/?q=…" maxLength={500} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinic_visit_hours">Physical visit hours</Label>
                <Input id="clinic_visit_hours" name="clinic_visit_hours" defaultValue={doctor?.clinic_visit_hours ?? ""} placeholder="Mon–Sat, 5pm–8pm" maxLength={200} />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="instagram_url">Instagram link</Label>
                <Input id="instagram_url" name="instagram_url" type="url" defaultValue={doctor?.instagram_url ?? ""} placeholder="https://instagram.com/…" maxLength={500} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="facebook_url">Facebook link</Label>
                <Input id="facebook_url" name="facebook_url" type="url" defaultValue={doctor?.facebook_url ?? ""} placeholder="https://facebook.com/…" maxLength={500} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="youtube_url">YouTube link</Label>
                <Input id="youtube_url" name="youtube_url" type="url" defaultValue={doctor?.youtube_url ?? ""} placeholder="https://youtube.com/@…" maxLength={500} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Short bio</Label>
              <Textarea id="bio" name="bio" defaultValue={doctor?.bio ?? ""} rows={3} maxLength={1000} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="consultation_fee">Consultation fee (₹)</Label>
                <Input id="consultation_fee" name="consultation_fee" type="number" min="0" step="0.01" defaultValue={doctor?.consultation_fee ?? 0} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="upi_id">UPI ID</Label>
                <Input id="upi_id" name="upi_id" defaultValue={doctor?.upi_id ?? ""} placeholder="yourname@okhdfcbank" maxLength={120} />
              </div>
            </div>

            <div className="rounded-2xl border bg-muted/30 p-4 space-y-3">
              <div>
                <h3 className="font-semibold text-sm">Payment QR code</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Patients will see your UPI ID and QR code to pay your consultation fee.
                </p>
              </div>
              <PaymentQRUpload
                userId={user!.id}
                doctorId={doctor?.id ?? null}
                qrUrl={doctor?.payment_qr_url ?? null}
                onChange={(url) => setDoctor((d) => (d ? { ...d, payment_qr_url: url } : d))}
              />
            </div>
            <Button type="submit" variant="hero" size="lg" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save profile"}
            </Button>
          </form>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="p-6">
          <div className="text-sm text-muted-foreground mb-2">Account status</div>
          {!doctor ? (
            <Badge variant="secondary">Not submitted</Badge>
          ) : doctor.status === "approved" ? (
            <Badge className="bg-primary text-primary-foreground">✓ Approved</Badge>
          ) : doctor.status === "pending" ? (
            <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> Pending review</Badge>
          ) : (
            <Badge variant="destructive">Suspended</Badge>
          )}
          <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
            {!doctor && "Fill in your profile so an admin can approve your account."}
            {doctor?.status === "pending" && "An admin will review and approve your profile shortly."}
            {doctor?.status === "approved" && "You're live! Patients can now book appointments with you."}
            {doctor?.status === "suspended" && "Your profile is suspended. Please contact the admin."}
          </p>
        </Card>

        {doctor?.status === "approved" && (
          <DoctorShareCard
            doctorId={doctor.id}
            doctorName={profile.full_name || "Doctor"}
            specialty={doctor.specialty}
          />
        )}
      </div>
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  if (status === "pending") return <Badge variant="secondary">Pending</Badge>;
  if (status === "confirmed") return <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>;
  if (status === "completed") return <Badge variant="outline">Completed</Badge>;
  if (status === "cancelled") return <Badge variant="destructive">Cancelled</Badge>;
  return null;
};

const AppointmentCard = ({
  a, doctorId, onChanged,
}: { a: any; doctorId: string; onChanged: () => void }) => {
  const navigate = useNavigate();
  const [rxOpen, setRxOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [busy, setBusy] = useState<null | "confirm" | "complete" | "cancel">(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const canChat = a.status === "confirmed" || a.status === "completed";
  const { count: unread, markSeen } = useUnreadMessages(a.id, canChat);

  useEffect(() => {
    if (canChat && searchParams.get("chat") === a.id) setChatOpen(true);
  }, [searchParams, canChat, a.id]);

  const handleChatOpenChange = (o: boolean) => {
    setChatOpen(o);
    if (o) markSeen();
    if (!o && searchParams.get("chat") === a.id) {
      searchParams.delete("chat");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const confirm = async () => {
    setBusy("confirm");
    const link = a.meeting_link || generateJitsiLink(a.id);
    const { error } = await supabase
      .from("appointments")
      .update({ status: "confirmed", meeting_link: link })
      .eq("id", a.id);
    setBusy(null);
    if (error) toast.error(error.message); else { toast.success("Appointment confirmed — patient notified"); onChanged(); }
  };
  const complete = async () => {
    setBusy("complete");
    const { error } = await supabase.from("appointments").update({ status: "completed" }).eq("id", a.id);
    setBusy(null);
    if (error) toast.error(error.message); else { toast.success("Marked completed"); onChanged(); }
  };
  const cancel = async () => {
    setBusy("cancel");
    const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", a.id);
    setBusy(null);
    if (error) toast.error(error.message); else { toast.success("Appointment cancelled"); onChanged(); }
  };

  const callHref = (() => {
    const room = roomNameFromLink(a.meeting_link);
    return room ? `/call/${encodeURIComponent(room)}` : null;
  })();
  const startCall = async () => {
    if (!callHref) return;
    // iOS Safari: request camera/mic synchronously inside the click gesture,
    // BEFORE the awaits below — otherwise the permission prompt is suppressed
    // and the call fails to connect on mobile.
    try {
      const p = navigator.mediaDevices?.getUserMedia?.({ audio: true, video: true });
      p?.then((stream) => {
        setTimeout(() => stream.getTracks().forEach((t) => t.stop()), 250);
      }).catch(() => { /* ignore — Jitsi reprompts */ });
    } catch { /* ignore */ }
    const room = roomNameFromLink(a.meeting_link)!;
    const patientUserId = a.patient?.user_id;
    if (patientUserId) {
      try {
        const { data: me } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
          .maybeSingle();
        const { data: doc } = await supabase
          .from("doctors")
          .select("photo_url")
          .eq("id", doctorId)
          .maybeSingle();
        const channel = supabase.channel(`incoming-calls:${patientUserId}`);
        await new Promise<void>((resolve) => {
          channel.subscribe((status) => {
            if (status === "SUBSCRIBED") resolve();
          });
          setTimeout(resolve, 1200);
        });
        await channel.send({
          type: "broadcast",
          event: "ringing",
          payload: {
            room,
            doctorName: me?.full_name ?? null,
            doctorPhoto: doc?.photo_url ?? null,
            appointmentId: a.id,
          },
        });
        setTimeout(() => { try { supabase.removeChannel(channel); } catch {} }, 2000);
        toast.success("Ringing patient…");
      } catch {
        /* ignore signaling errors and still join */
      }
    }
    navigate(callHref);
  };
  const copyLink = async () => {
    if (!callHref) return;
    const fullUrl = `${window.location.origin}${callHref}`;
    await navigator.clipboard.writeText(fullUrl);
    toast.success("Video link copied");
  };


  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-semibold">{a.patient?.profile?.full_name ?? "Patient"}</span>
            <StatusBadge status={a.status} />
          </div>
          <div className="text-sm text-muted-foreground">
            {format(new Date(a.scheduled_at), "MMM d, yyyy 'at' h:mm a")}
          </div>
          {a.reason && <div className="text-sm mt-2 text-foreground/80">"{a.reason}"</div>}
          {a.meeting_link && a.status === "confirmed" && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <Button size="sm" variant="hero" onClick={startCall}>
                <Video className="w-4 h-4" /> Start video call
              </Button>
              {(() => {
                const digits = String(a.patient?.profile?.phone ?? "").replace(/[^0-9]/g, "");
                if (!digits || !callHref) return null;
                const text = encodeURIComponent(
                  `Hi ${a.patient?.profile?.full_name ?? ""}, your video consultation on Instant Clinic is ready.\nJoin here: ${window.location.origin}${callHref}`,
                );
                return (
                  <a href={`https://wa.me/${digits}?text=${text}`} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" className="bg-[hsl(142_70%_45%)] text-white hover:bg-[hsl(142_70%_40%)]">
                      <MessageCircle className="w-4 h-4" /> Send link on WhatsApp
                    </Button>
                  </a>
                );
              })()}
              <Button size="sm" variant="ghost" onClick={copyLink}>
                <Copy className="w-4 h-4" /> Copy link
              </Button>
            </div>
          )}

          {a.status === "confirmed" && a.patient?.profile?.phone && (() => {
            const digits = String(a.patient.profile.phone).replace(/[^0-9]/g, "");
            if (!digits) return null;
            const msg = encodeURIComponent(
              `Hi ${a.patient?.profile?.full_name ?? ""}, this is Dr. regarding your confirmed appointment on ${format(new Date(a.scheduled_at), "MMM d, yyyy 'at' h:mm a")}.`,
            );
            return (
              <div className="mt-3">
                <a href={`https://wa.me/${digits}?text=${msg}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-[hsl(142_70%_45%)] text-white hover:bg-[hsl(142_70%_40%)]">
                    <MessageCircle className="w-4 h-4" /> WhatsApp patient
                  </Button>
                </a>
              </div>
            );
          })()}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap shrink-0">
          <Button size="sm" variant="outline" onClick={() => setRecordsOpen(true)}>
            <FolderOpen className="w-4 h-4" /> Records
          </Button>
          {a.status === "pending" && (
            <>
              <Button size="sm" variant="hero" onClick={confirm} disabled={busy !== null}>
                {busy === "confirm" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Confirm
              </Button>
              <Button size="sm" variant="outline" onClick={cancel} disabled={busy !== null}>
                <X className="w-4 h-4" /> Decline
              </Button>
            </>
          )}
          {a.status === "confirmed" && (
            <>
              <Button size="sm" variant="outline" onClick={() => handleChatOpenChange(true)} className="relative">
                <MessageCircle className="w-4 h-4" /> Chat
                {unread > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Button>
              <Dialog open={rxOpen} onOpenChange={setRxOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="soft"><FileText className="w-4 h-4" /> Prescribe</Button>
                </DialogTrigger>
                <PrescriptionDialog
                  appointment={a}
                  doctorId={doctorId}
                  onDone={() => { setRxOpen(false); onChanged(); }}
                />
              </Dialog>
              <Button size="sm" variant="outline" onClick={complete} disabled={busy !== null}>
                {busy === "complete" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Complete
              </Button>
              <Button size="sm" variant="ghost" onClick={cancel} disabled={busy !== null}>
                <X className="w-4 h-4" /> Cancel
              </Button>
            </>
          )}
          {a.status === "completed" && (
            <>
              <Button size="sm" variant="outline" onClick={() => handleChatOpenChange(true)} className="relative">
                <MessageCircle className="w-4 h-4" /> Chat
                {unread > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Button>
              <Dialog open={rxOpen} onOpenChange={setRxOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="soft"><FileText className="w-4 h-4" /> Add prescription</Button>
                </DialogTrigger>
                <PrescriptionDialog
                  appointment={a}
                  doctorId={doctorId}
                  onDone={() => { setRxOpen(false); onChanged(); }}
                />
              </Dialog>
            </>
          )}
        </div>
      </div>
      {a.patient?.id && (
        <PatientRecordsViewer
          open={recordsOpen}
          onOpenChange={setRecordsOpen}
          patientId={a.patient.id}
          patientUserId={a.patient.user_id ?? null}
          patientName={a.patient?.profile?.full_name ?? null}
        />
      )}
      {canChat && (
        <AppointmentChat
          open={chatOpen}
          onOpenChange={handleChatOpenChange}
          appointmentId={a.id}
          counterpartName={a.patient?.profile?.full_name ?? "Patient"}
        />
      )}
    </Card>
  );
};

const AppointmentsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [items, setItems] = useState<any[]>([]);

  const load = async () => {
    if (!user) return;
    const { data: d } = await supabase.from("doctors").select("id, status").eq("user_id", user.id).maybeSingle();
    if (!d) { setLoading(false); return; }
    setDoctorId(d.id);
    const { data: appts, error: apptsErr } = await supabase
      .from("appointments")
      .select("*, patient:patients(id, user_id)")
      .eq("doctor_id", d.id)
      .order("scheduled_at", { ascending: false });
    if (apptsErr) {
      toast.error(apptsErr.message);
      setLoading(false);
      return;
    }
    const userIds = Array.from(
      new Set((appts ?? []).map((a: any) => a.patient?.user_id).filter(Boolean)),
    );
    let profileMap: Record<string, { full_name: string | null; email: string | null }> = {};
    if (userIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name, email, phone")
        .in("user_id", userIds);
      profileMap = Object.fromEntries(
        (profs ?? []).map((p: any) => [p.user_id, { full_name: p.full_name, email: p.email, phone: p.phone }]),
      );
    }
    const merged = (appts ?? []).map((a: any) => ({
      ...a,
      patient: a.patient
        ? { ...a.patient, profile: profileMap[a.patient.user_id] ?? { full_name: null, email: null, phone: null } }
        : null,
    }));
    setItems(merged);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  // Realtime: refresh when any of this doctor's appointments change
  useEffect(() => {
    if (!doctorId) return;
    const ch = supabase
      .channel(`appts-doctor-${doctorId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `doctor_id=eq.${doctorId}` },
        () => load(),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [doctorId]);

  const buckets = useMemo(() => {
    const now = new Date();
    const pending = items.filter((a) => a.status === "pending");
    const upcoming = items
      .filter((a) => a.status === "confirmed" && isAfter(new Date(a.scheduled_at), now))
      .sort((x, y) => +new Date(x.scheduled_at) - +new Date(y.scheduled_at));
    const past = items.filter(
      (a) => a.status === "completed" || a.status === "cancelled" ||
        (a.status === "confirmed" && isBefore(new Date(a.scheduled_at), now)),
    );
    return { pending, upcoming, past };
  }, [items]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;
  if (!doctorId) return <p className="text-muted-foreground">Complete your profile first.</p>;

  const Empty = ({ label }: { label: string }) => (
    <Card className="p-8 text-center text-muted-foreground">{label}</Card>
  );

  return (
    <Tabs defaultValue="upcoming">
      <TabsList>
        <TabsTrigger value="pending">
          Pending {buckets.pending.length > 0 && (
            <Badge variant="secondary" className="ml-2 bg-accent text-accent-foreground">{buckets.pending.length}</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="upcoming">
          Upcoming {buckets.upcoming.length > 0 && (
            <Badge variant="secondary" className="ml-2">{buckets.upcoming.length}</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
      </TabsList>

      <TabsContent value="pending" className="mt-6 space-y-3">
        {buckets.pending.length === 0
          ? <Empty label="No pending requests." />
          : buckets.pending.map((a) => (
              <AppointmentCard key={a.id} a={a} doctorId={doctorId} onChanged={load} />
            ))}
      </TabsContent>

      <TabsContent value="upcoming" className="mt-6 space-y-3">
        {buckets.upcoming.length === 0
          ? <Empty label="No upcoming appointments." />
          : buckets.upcoming.map((a) => (
              <AppointmentCard key={a.id} a={a} doctorId={doctorId} onChanged={load} />
            ))}
      </TabsContent>

      <TabsContent value="past" className="mt-6 space-y-3">
        {buckets.past.length === 0
          ? <Empty label="No past appointments." />
          : buckets.past.map((a) => (
              <AppointmentCard key={a.id} a={a} doctorId={doctorId} onChanged={load} />
            ))}
      </TabsContent>
    </Tabs>
  );
};

type Med = { name: string; dosage: string; frequency: string; duration: string; instructions: string };

const PrescriptionDialog = ({ appointment, doctorId, onDone }: { appointment: any; doctorId: string; onDone: () => void }) => {
  const { user } = useAuth();
  const [meds, setMeds] = useState<Med[]>([{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("prescriptions")
        .select("id, issued_at, diagnosis, medications, attachment_url, notes")
        .eq("patient_id", appointment.patient_id)
        .order("issued_at", { ascending: false })
        .limit(5);
      setHistory(data ?? []);
      setHistoryLoading(false);
    })();
  }, [appointment.patient_id]);

  const updateMed = (i: number, key: keyof Med, val: string) => {
    setMeds((m) => m.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  };

  const onFile = (f: File | null) => {
    if (!f) { setFile(null); return; }
    if (f.size > 10 * 1024 * 1024) { toast.error("File must be under 10 MB"); return; }
    const ok = ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(f.type);
    if (!ok) { toast.error("Only PDF, JPG, PNG or WebP files are allowed"); return; }
    setFile(f);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const fd = new FormData(e.currentTarget);
    const cleanMeds = meds.filter((m) => m.name.trim());
    if (cleanMeds.length === 0 && !file) {
      return toast.error("Add at least one medication or upload a prescription file");
    }

    setBusy(true);
    let attachment_url: string | null = null;
    try {
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
        const path = `${user.id}/${appointment.id}-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("prescriptions")
          .upload(path, file, { upsert: false, contentType: file.type });
        if (upErr) throw upErr;
        attachment_url = path;
      }

      const { error } = await supabase.from("prescriptions").insert({
        appointment_id: appointment.id,
        patient_id: appointment.patient_id,
        doctor_id: doctorId,
        diagnosis: String(fd.get("diagnosis") || "").trim() || null,
        notes: String(fd.get("notes") || "").trim() || null,
        medications: cleanMeds,
        attachment_url,
      });
      if (error) throw error;
      toast.success("Prescription issued — patient notified");
      onDone();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to issue prescription");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Issue digital prescription</DialogTitle>
        <p className="text-sm text-muted-foreground">
          For {appointment.patient?.profile?.full_name ?? "patient"} ·{" "}
          {format(new Date(appointment.scheduled_at), "MMM d, yyyy")}
        </p>
      </DialogHeader>

      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="diagnosis">Diagnosis</Label>
          <Input id="diagnosis" name="diagnosis" maxLength={300} placeholder="e.g. Acute pharyngitis" />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Medications</Label>
            <Button
              type="button" variant="ghost" size="sm"
              onClick={() => setMeds([...meds, { name: "", dosage: "", frequency: "", duration: "", instructions: "" }])}
            >
              <Plus className="w-4 h-4" /> Add medication
            </Button>
          </div>
          <div className="space-y-3">
            {meds.map((m, i) => (
              <div key={i} className="rounded-lg border bg-secondary/30 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Medication {i + 1}</span>
                  {meds.length > 1 && (
                    <Button
                      type="button" size="icon" variant="ghost" className="h-7 w-7"
                      onClick={() => setMeds((arr) => arr.filter((_, idx) => idx !== i))}
                      aria-label="Remove medication"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <Input placeholder="Name (e.g. Amoxicillin 500 mg)" value={m.name}
                    onChange={(e) => updateMed(i, "name", e.target.value)} maxLength={120} />
                  <Input placeholder="Dosage (e.g. 1 tablet)" value={m.dosage}
                    onChange={(e) => updateMed(i, "dosage", e.target.value)} maxLength={60} />
                  <Input placeholder="Frequency (e.g. 1-0-1 after food)" value={m.frequency}
                    onChange={(e) => updateMed(i, "frequency", e.target.value)} maxLength={80} />
                  <Input placeholder="Duration (e.g. 5 days)" value={m.duration}
                    onChange={(e) => updateMed(i, "duration", e.target.value)} maxLength={60} />
                </div>
                <Input placeholder="Instructions (optional)" value={m.instructions}
                  onChange={(e) => updateMed(i, "instructions", e.target.value)} maxLength={200} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Notes / advice</Label>
          <Textarea id="notes" name="notes" rows={3} maxLength={1000}
            placeholder="Lifestyle advice, follow-up instructions, red flags…" />
        </div>

        <div className="space-y-2">
          <Label>Upload prescription file (optional)</Label>
          <p className="text-xs text-muted-foreground">
            Attach a PDF or image (max 10 MB). Useful for handwritten or signed prescriptions.
          </p>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border bg-background hover:bg-secondary cursor-pointer text-sm">
              <Upload className="w-4 h-4" />
              <span>{file ? "Change file" : "Choose file"}</span>
              <input
                type="file" className="hidden"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => onFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                <Paperclip className="w-4 h-4 shrink-0" />
                <span className="truncate">{file.name}</span>
                <Button type="button" size="icon" variant="ghost" className="h-6 w-6"
                  onClick={() => setFile(null)} aria-label="Remove file">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {!historyLoading && history.length > 0 && (
          <div className="rounded-lg border p-3 bg-secondary/20">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              Recent prescriptions for this patient
            </div>
            <ul className="text-sm space-y-1">
              {history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {format(new Date(h.issued_at), "MMM d, yyyy")} —{" "}
                    {h.diagnosis ?? `${(h.medications as any[])?.length ?? 0} medication(s)`}
                  </span>
                  {h.attachment_url && (
                    <Badge variant="outline" className="shrink-0">
                      <Paperclip className="w-3 h-3 mr-1" /> file
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter>
          <Button type="submit" variant="hero" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Issue prescription
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
};

const Doctor = () => {
  const nav = [
    { to: "/doctor", label: "Appointments" },
    { to: "/doctor/queue", label: "Token queue" },
    { to: "/doctor/availability", label: "Availability" },
    { to: "/doctor/profile", label: "Profile" },
  ];
  useEffect(() => {
    import("@/lib/seo").then(({ applySeo }) =>
      applySeo({
        title: "Doctor dashboard — Instant Clinic",
        description:
          "Manage your Instant Clinic appointments, set availability and update your professional profile from the doctor dashboard.",
        canonical: "https://www.instantclinic.online/doctor",
        robots: "noindex, nofollow",
      })
    );
  }, []);
  return (
    <DashboardShell nav={nav} title="Doctor dashboard">
      <Routes>
        <Route index element={<AppointmentsTab />} />
        <Route path="queue" element={<DoctorTokenQueue />} />
        <Route path="availability" element={<AvailabilityTab />} />
        <Route path="profile" element={<ProfileTab />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Routes>
    </DashboardShell>
  );
};

export default Doctor;
