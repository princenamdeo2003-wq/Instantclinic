import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, CheckCircle2, X, Play, Stethoscope, Trash2 } from "lucide-react";
import { toast } from "sonner";

const tone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  suspended: "bg-destructive/10 text-destructive",
};

const HospitalDoctorSubmissionsCard = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("hospital_doctor_submissions")
      .select("*, hospitals(name, city, kind)")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: "approved" | "pending" | "suspended") => {
    const { error } = await supabase
      .from("hospital_doctor_submissions")
      .update({ status, admin_note: notes[id]?.trim() || null })
      .eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success(status === "suspended" ? "Rejected" : `Marked ${status}`); load(); }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("hospital_doctor_submissions").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Entry deleted"); load(); }
  };

  if (loading) return <div className="grid place-items-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  if (!rows.length) return <Card className="p-8 text-center text-muted-foreground">No hospital-submitted doctors yet.</Card>;

  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <Card key={r.id} className="p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Stethoscope className="w-4 h-4 text-primary" />
                <h3 className="font-medium truncate">{drName(r.full_name)}</h3>
                <Badge className={tone[r.status]}>{r.status === "suspended" ? "rejected" : r.status}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {[r.specialty, r.qualifications, r.registration_no ? `Reg. ${r.registration_no}` : null, r.experience_years ? `${r.experience_years} yrs` : null].filter(Boolean).join(" · ")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Submitted by {r.hospitals?.name ?? "Unknown facility"}{r.hospitals?.city ? `, ${r.hospitals.city}` : ""}
              </p>
              {r.phone && <p className="text-xs text-muted-foreground">Phone: {r.phone}</p>}
              {r.bio && <p className="text-sm text-foreground/90 mt-2">{r.bio}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {r.status !== "approved" && (
                <Button size="sm" variant="hero" onClick={() => setStatus(r.id, "approved")}>
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </Button>
              )}
              {r.status === "pending" && (
                <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "suspended")}>
                  <X className="w-4 h-4" /> Reject
                </Button>
              )}
              {r.status === "approved" && (
                <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "pending")}>
                  <Play className="w-4 h-4" /> Move to pending
                </Button>
              )}
              <Button size="sm" variant="destructive" onClick={() => remove(r.id)}>
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            </div>
          </div>
          <Input
            placeholder="Optional note to the hospital (shown on rejection)"
            maxLength={300}
            value={notes[r.id] ?? r.admin_note ?? ""}
            onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
          />
        </Card>
      ))}
    </div>
  );
};

export default HospitalDoctorSubmissionsCard;
