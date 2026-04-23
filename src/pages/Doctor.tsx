import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { DashboardShell } from "@/components/DashboardShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Video, FileText, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { generateJitsiLink } from "@/lib/jitsi";
import { format } from "date-fns";
import { DoctorShareCard } from "@/components/DoctorShareCard";
import { DoctorPhotoUpload } from "@/components/DoctorPhotoUpload";

type DoctorRow = {
  id: string; user_id: string; registration_no: string; qualifications: string;
  specialty: string | null; address: string | null; bio: string | null;
  consultation_fee: number | null; status: "pending" | "approved" | "suspended";
  photo_url: string | null;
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
      if (d) setDoctor(d as DoctorRow);
      if (p) setProfile({ full_name: p.full_name ?? "", phone: p.phone ?? "" });
      setLoading(false);
    })();
  }, [user]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const fd = new FormData(e.currentTarget);
    const payload = {
      registration_no: String(fd.get("registration_no") || "").trim(),
      qualifications: String(fd.get("qualifications") || "").trim(),
      specialty: String(fd.get("specialty") || "").trim() || null,
      address: String(fd.get("address") || "").trim() || null,
      bio: String(fd.get("bio") || "").trim() || null,
      consultation_fee: Number(fd.get("consultation_fee") || 0),
    };
    if (!payload.registration_no || !payload.qualifications) {
      return toast.error("Registration number and qualifications are required");
    }
    setSaving(true);
    const profilePayload = {
      full_name: String(fd.get("full_name") || "").trim(),
      phone: String(fd.get("phone") || "").trim() || null,
    };
    await supabase.from("profiles").update(profilePayload).eq("user_id", user.id);

    if (doctor) {
      const { error } = await supabase.from("doctors").update(payload).eq("user_id", user.id);
      if (error) toast.error(error.message);
      else toast.success("Profile updated");
    } else {
      const { data, error } = await supabase.from("doctors").insert({ user_id: user.id, ...payload }).select().maybeSingle();
      if (error) toast.error(error.message);
      else {
        setDoctor(data as DoctorRow);
        toast.success("Profile created — pending admin approval");
      }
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
            <div className="space-y-2">
              <Label htmlFor="address">Clinic address</Label>
              <Textarea id="address" name="address" defaultValue={doctor?.address ?? ""} rows={2} maxLength={500} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Short bio</Label>
              <Textarea id="bio" name="bio" defaultValue={doctor?.bio ?? ""} rows={3} maxLength={1000} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="consultation_fee">Consultation fee (₹)</Label>
              <Input id="consultation_fee" name="consultation_fee" type="number" min="0" step="0.01" defaultValue={doctor?.consultation_fee ?? 0} />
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

const AppointmentsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [rxOpen, setRxOpen] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const { data: d } = await supabase.from("doctors").select("id, status").eq("user_id", user.id).maybeSingle();
    if (!d) { setLoading(false); return; }
    setDoctorId(d.id);
    const { data } = await supabase
      .from("appointments")
      .select("*, patient:patients(id, user_id, profile:profiles!inner(full_name, email))")
      .eq("doctor_id", d.id)
      .order("scheduled_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const confirm = async (a: any) => {
    const link = generateJitsiLink(a.id);
    const { error } = await supabase.from("appointments").update({ status: "confirmed", meeting_link: link }).eq("id", a.id);
    if (error) toast.error(error.message); else { toast.success("Appointment confirmed"); load(); }
  };

  const complete = async (a: any) => {
    const { error } = await supabase.from("appointments").update({ status: "completed" }).eq("id", a.id);
    if (error) toast.error(error.message); else { toast.success("Marked completed"); load(); }
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;
  if (!doctorId) return <p className="text-muted-foreground">Complete your profile first.</p>;

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">No appointments yet.</Card>
      )}
      {items.map((a) => (
        <Card key={a.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold">{a.patient?.profile?.full_name ?? "Patient"}</span>
                {a.status === "pending" && <Badge variant="secondary">Pending</Badge>}
                {a.status === "confirmed" && <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>}
                {a.status === "completed" && <Badge variant="outline">Completed</Badge>}
                {a.status === "cancelled" && <Badge variant="destructive">Cancelled</Badge>}
              </div>
              <div className="text-sm text-muted-foreground">
                {format(new Date(a.scheduled_at), "MMM d, yyyy 'at' h:mm a")}
              </div>
              {a.reason && <div className="text-sm mt-2">{a.reason}</div>}
              {a.meeting_link && (
                <a href={a.meeting_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline mt-2">
                  <Video className="w-4 h-4" /> Join video call
                </a>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {a.status === "pending" && (
                <Button size="sm" variant="hero" onClick={() => confirm(a)}>
                  <CheckCircle2 className="w-4 h-4" /> Confirm
                </Button>
              )}
              {a.status === "confirmed" && (
                <>
                  <Dialog open={rxOpen === a.id} onOpenChange={(o) => setRxOpen(o ? a.id : null)}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="soft"><FileText className="w-4 h-4" /> Prescribe</Button>
                    </DialogTrigger>
                    <PrescriptionDialog appointment={a} doctorId={doctorId} onDone={() => { setRxOpen(null); load(); }} />
                  </Dialog>
                  <Button size="sm" variant="outline" onClick={() => complete(a)}>Complete</Button>
                </>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

const PrescriptionDialog = ({ appointment, doctorId, onDone }: { appointment: any; doctorId: string; onDone: () => void }) => {
  const [meds, setMeds] = useState([{ name: "", dosage: "", frequency: "" }]);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const cleanMeds = meds.filter((m) => m.name.trim());
    if (cleanMeds.length === 0) return toast.error("Add at least one medication");
    setBusy(true);
    const { error } = await supabase.from("prescriptions").insert({
      appointment_id: appointment.id,
      patient_id: appointment.patient_id,
      doctor_id: doctorId,
      diagnosis: String(fd.get("diagnosis") || "").trim() || null,
      notes: String(fd.get("notes") || "").trim() || null,
      medications: cleanMeds,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Prescription issued");
    onDone();
  };

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Issue digital prescription</DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="diagnosis">Diagnosis</Label>
          <Input id="diagnosis" name="diagnosis" maxLength={300} />
        </div>
        <div className="space-y-2">
          <Label>Medications</Label>
          {meds.map((m, i) => (
            <div key={i} className="grid grid-cols-3 gap-2">
              <Input placeholder="Name" value={m.name} onChange={(e) => { const c = [...meds]; c[i].name = e.target.value; setMeds(c); }} maxLength={100} />
              <Input placeholder="Dosage" value={m.dosage} onChange={(e) => { const c = [...meds]; c[i].dosage = e.target.value; setMeds(c); }} maxLength={50} />
              <Input placeholder="Frequency" value={m.frequency} onChange={(e) => { const c = [...meds]; c[i].frequency = e.target.value; setMeds(c); }} maxLength={50} />
            </div>
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={() => setMeds([...meds, { name: "", dosage: "", frequency: "" }])}>
            + Add medication
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" name="notes" rows={3} maxLength={1000} />
        </div>
        <DialogFooter>
          <Button type="submit" variant="hero" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Issue prescription"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
};

const Doctor = () => {
  const nav = [
    { to: "/doctor", label: "Appointments" },
    { to: "/doctor/profile", label: "Profile" },
  ];
  return (
    <DashboardShell nav={nav} title="Doctor dashboard">
      <Routes>
        <Route index element={<AppointmentsTab />} />
        <Route path="profile" element={<ProfileTab />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Routes>
    </DashboardShell>
  );
};

export default Doctor;
