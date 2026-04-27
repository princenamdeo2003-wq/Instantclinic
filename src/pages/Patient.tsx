import { useEffect, useState } from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { DashboardShell } from "@/components/DashboardShell";
import { useAuth } from "@/hooks/useAuth";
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
import { Loader2, Video, Calendar, FileText, Stethoscope, MapPin, FolderHeart, User } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { PatientRecords } from "@/components/PatientRecords";

const ProfileTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [patient, setPatient] = useState({ date_of_birth: "", gender: "", address: "", medical_history: "" });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: pat }] = await Promise.all([
        supabase.from("profiles").select("full_name, phone").eq("user_id", user.id).maybeSingle(),
        supabase.from("patients").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      if (p) setProfile({ full_name: p.full_name ?? "", phone: p.phone ?? "" });
      if (pat) setPatient({
        date_of_birth: pat.date_of_birth ?? "",
        gender: pat.gender ?? "",
        address: pat.address ?? "",
        medical_history: pat.medical_history ?? "",
      });
      setLoading(false);
    })();
  }, [user]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const fd = new FormData(e.currentTarget);

    const fullName = String(fd.get("full_name") || "").trim();
    if (!fullName) {
      setSaving(false);
      return toast.error("Please enter your full name");
    }

    // 1) Update the profile (created automatically on signup)
    const { error: profErr } = await supabase.from("profiles").update({
      full_name: fullName,
      phone: String(fd.get("phone") || "").trim() || null,
    }).eq("user_id", user.id);
    if (profErr) {
      setSaving(false);
      return toast.error(profErr.message);
    }

    // 2) Insert or update patient row (no unique constraint on user_id, so handle manually)
    const patPayload = {
      date_of_birth: String(fd.get("date_of_birth") || "") || null,
      gender: String(fd.get("gender") || "").trim() || null,
      address: String(fd.get("address") || "").trim() || null,
      medical_history: String(fd.get("medical_history") || "").trim() || null,
    };

    const { data: existing, error: selErr } = await supabase
      .from("patients")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (selErr) {
      setSaving(false);
      return toast.error(selErr.message);
    }

    let patErr: any = null;
    if (existing) {
      const { error } = await supabase
        .from("patients")
        .update(patPayload)
        .eq("id", existing.id);
      patErr = error;
    } else {
      const { error } = await supabase
        .from("patients")
        .insert({ user_id: user.id, ...patPayload });
      patErr = error;
    }

    setSaving(false);
    if (patErr) toast.error(patErr.message);
    else toast.success("Profile saved successfully");
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <Card className="p-6 lg:p-8 max-w-3xl">
      <form onSubmit={save} className="space-y-5">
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
            <Label htmlFor="date_of_birth">Date of birth</Label>
            <Input id="date_of_birth" name="date_of_birth" type="date" defaultValue={patient.date_of_birth} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gender">Gender</Label>
            <Input id="gender" name="gender" defaultValue={patient.gender} maxLength={30} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Address</Label>
          <Textarea id="address" name="address" rows={2} defaultValue={patient.address} maxLength={500} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="medical_history">Medical history</Label>
          <Textarea id="medical_history" name="medical_history" rows={4} defaultValue={patient.medical_history} maxLength={2000} placeholder="Allergies, conditions, medications..." />
        </div>
        <Button type="submit" variant="hero" size="lg" disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save profile"}
        </Button>
      </form>
    </Card>
  );
};

const DoctorsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [bookOpen, setBookOpen] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("doctors")
        .select("*, profile:profiles!inner(full_name)")
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      setDoctors(data ?? []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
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
              <h3 className="font-display text-lg font-semibold truncate">Dr. {d.profile?.full_name}</h3>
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
          <div className="flex items-center justify-between mt-5 pt-4 border-t">
            <div className="text-sm">
              <span className="text-muted-foreground">Fee </span>
              <span className="font-semibold">₹{Number(d.consultation_fee || 0).toLocaleString("en-IN")}</span>
            </div>
            <Dialog open={bookOpen === d.id} onOpenChange={(o) => setBookOpen(o ? d.id : null)}>
              <DialogTrigger asChild>
                <Button size="sm" variant="hero" className="rounded-full">Book</Button>
              </DialogTrigger>
              <BookDialog doctor={d} onDone={() => setBookOpen(null)} />
            </Dialog>
          </div>
        </Card>
      ))}
    </div>
  );
};

const BookDialog = ({ doctor, onDone }: { doctor: any; onDone: () => void }) => {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const fd = new FormData(e.currentTarget);
    const when = String(fd.get("scheduled_at") || "");
    const reason = String(fd.get("reason") || "").trim();
    if (!when) return toast.error("Pick a date & time");
    setBusy(true);

    let { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
    if (!pat) {
      const { data: created, error } = await supabase.from("patients").insert({ user_id: user.id }).select("id").maybeSingle();
      if (error) { setBusy(false); return toast.error(error.message); }
      pat = created;
    }

    const { error } = await supabase.from("appointments").insert({
      patient_id: pat!.id,
      doctor_id: doctor.id,
      scheduled_at: new Date(when).toISOString(),
      reason: reason || null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Appointment requested — awaiting doctor confirmation");
    onDone();
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Book with Dr. {doctor.profile?.full_name}</DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="scheduled_at">Date & time</Label>
          <Input id="scheduled_at" name="scheduled_at" type="datetime-local" required min={new Date().toISOString().slice(0, 16)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reason">Reason for visit</Label>
          <Textarea id="reason" name="reason" rows={3} maxLength={500} />
        </div>
        <DialogFooter>
          <Button type="submit" variant="hero" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Request appointment"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
};

const AppointmentsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat) { setLoading(false); return; }
      const { data } = await supabase
        .from("appointments")
        .select("*, doctor:doctors(specialty, profile:profiles!inner(full_name))")
        .eq("patient_id", pat.id)
        .order("scheduled_at", { ascending: false });
      setItems(data ?? []);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-3">
      {items.length === 0 && <Card className="p-8 text-center text-muted-foreground">No appointments yet. <Link to="/patient/doctors" className="text-primary hover:underline">Find a doctor</Link>.</Card>}
      {items.map((a) => (
        <Card key={a.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold">Dr. {a.doctor?.profile?.full_name}</span>
                {a.status === "pending" && <Badge variant="secondary">Awaiting confirmation</Badge>}
                {a.status === "confirmed" && <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>}
                {a.status === "completed" && <Badge variant="outline">Completed</Badge>}
                {a.status === "cancelled" && <Badge variant="destructive">Cancelled</Badge>}
              </div>
              {a.doctor?.specialty && <div className="text-xs text-muted-foreground">{a.doctor.specialty}</div>}
              <div className="text-sm text-muted-foreground mt-1">
                <Calendar className="w-3.5 h-3.5 inline mr-1" /> {format(new Date(a.scheduled_at), "MMM d, yyyy 'at' h:mm a")}
              </div>
              {a.reason && <div className="text-sm mt-2">{a.reason}</div>}
            </div>
            {a.meeting_link && a.status === "confirmed" && (
              <a href={a.meeting_link} target="_blank" rel="noreferrer">
                <Button size="sm" variant="hero"><Video className="w-4 h-4" /> Join</Button>
              </a>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
};

const PrescriptionsTab = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat) { setLoading(false); return; }
      const { data } = await supabase
        .from("prescriptions")
        .select("*, doctor:doctors(specialty, profile:profiles!inner(full_name))")
        .eq("patient_id", pat.id)
        .order("issued_at", { ascending: false });
      setItems(data ?? []);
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
                <span className="font-semibold">Dr. {rx.doctor?.profile?.full_name}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Issued {format(new Date(rx.issued_at), "MMM d, yyyy")}
              </div>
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
    { to: "/patient/doctors", label: "Find a doctor" },
    { to: "/patient/prescriptions", label: "Prescriptions" },
    { to: "/patient/profile", label: "Profile" },
  ];
  return (
    <DashboardShell nav={nav} title="My health">
      <Routes>
        <Route index element={<AppointmentsTab />} />
        <Route path="doctors" element={<DoctorsTab />} />
        <Route path="prescriptions" element={<PrescriptionsTab />} />
        <Route path="profile" element={<ProfileTab />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    </DashboardShell>
  );
};

export default Patient;
