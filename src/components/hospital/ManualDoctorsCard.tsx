import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import ManualDoctorHoursDialog from "@/components/hospital/ManualDoctorHoursDialog";

type Props = { hospitalId: string; onCountChange?: (n: number) => void };

const empty = {
  full_name: "",
  specialty: "",
  qualifications: "",
  registration_no: "",
  experience_years: "",
  phone: "",
  photo_url: "",
  consultation_fee: "",
  bio: "",
};

const tone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  suspended: "bg-destructive/10 text-destructive",
};

const ManualDoctorsCard = ({ hospitalId, onCountChange }: Props) => {
  const [rows, setRows] = useState<any[]>([]);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("hospital_doctor_submissions")
      .select("*")
      .eq("hospital_id", hospitalId)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows(data ?? []);
    onCountChange?.((data ?? []).length);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [hospitalId]);

  const submit = async () => {
    const name = form.full_name.trim();
    const quals = form.qualifications.trim();
    if (!name) return toast.error("Doctor name is required");
    if (!quals) return toast.error("Qualifications are required");
    if (form.photo_url.trim() && !/^https?:\/\//i.test(form.photo_url.trim())) {
      return toast.error("Photo link must start with http(s)://");
    }
    setSaving(true);
    const { error } = await supabase.from("hospital_doctor_submissions").insert({
      hospital_id: hospitalId,
      full_name: name,
      qualifications: quals,
      specialty: form.specialty.trim() || null,
      registration_no: form.registration_no.trim() || null,
      experience_years: form.experience_years ? Number(form.experience_years) : null,
      phone: form.phone.trim() || null,
      photo_url: form.photo_url.trim() || null,
      consultation_fee: form.consultation_fee ? Number(form.consultation_fee) : null,
      bio: form.bio.trim() || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Doctor submitted — awaiting admin approval");
    setForm(empty);
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("hospital_doctor_submissions").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Entry removed"); load(); }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-primary" />
          <h2 className="font-medium">Add a doctor manually</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          For doctors who are not registered on InstantClinic. Our admin team reviews each entry before it appears on your public page.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="md-name">Full name *</Label>
            <Input id="md-name" maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Anita Sharma" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-spec">Specialty</Label>
            <Input id="md-spec" maxLength={80} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="Cardiologist" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-qual">Qualifications *</Label>
            <Input id="md-qual" maxLength={160} value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} placeholder="MBBS, MD" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-reg">Registration number</Label>
            <Input id="md-reg" maxLength={60} value={form.registration_no} onChange={(e) => setForm({ ...form, registration_no: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-exp">Experience (years)</Label>
            <Input id="md-exp" type="number" min="0" max="70" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-fee">Consultation fee (₹)</Label>
            <Input id="md-fee" type="number" min="0" step="0.01" value={form.consultation_fee} onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-phone">Phone</Label>
            <Input id="md-phone" maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="md-photo">Photo link</Label>
            <Input id="md-photo" maxLength={500} value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="md-bio">Short bio</Label>
          <Textarea id="md-bio" rows={3} maxLength={1000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>
        <Button variant="hero" onClick={submit} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Submit for approval
        </Button>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-medium">Manually added doctors</h2>
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        ) : rows.length ? (
          rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
              <div className="min-w-0">
                <div className="font-medium truncate flex items-center gap-2">
                  {drName(r.full_name)}
                  <Badge className={tone[r.status]}>{r.status === "suspended" ? "rejected" : r.status}</Badge>
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {[r.specialty, r.qualifications, r.experience_years ? `${r.experience_years} yrs` : null].filter(Boolean).join(" · ")}
                </div>
                {r.status === "approved" && (
                  <div className="text-xs text-muted-foreground">Slot length: {r.slot_minutes ?? 15} min</div>
                )}
                {r.admin_note && <div className="text-xs text-destructive mt-1">Admin note: {r.admin_note}</div>}
              </div>
              <div className="flex items-center gap-2">
                {r.status === "approved" && (
                  <ManualDoctorHoursDialog
                    submissionId={r.id}
                    hospitalId={hospitalId}
                    doctorName={r.full_name}
                    slotMinutes={r.slot_minutes ?? 15}
                    onSaved={load}
                  />
                )}
                <Button size="sm" variant="ghost" onClick={() => remove(r.id)}>
                  <Trash2 className="w-4 h-4" /> Remove
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No manually added doctors yet.</p>
        )}
      </Card>
    </div>
  );
};

export default ManualDoctorsCard;
