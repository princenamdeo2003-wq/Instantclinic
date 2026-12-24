import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, Check, Loader2, X, CheckCheck } from "lucide-react";
import { toast } from "sonner";

const tone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-primary/10 text-primary",
  cancelled: "bg-destructive/10 text-destructive",
};

type Props = { hospitalId: string; onCountChange?: (n: number) => void };

const HospitalAppointmentsCard = ({ hospitalId, onCountChange }: Props) => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);

  const load = async () => {
    const { data, error } = await supabase
      .from("hospital_appointments")
      .select("*, hospital_doctor_submissions(full_name, specialty)")
      .eq("hospital_id", hospitalId)
      .order("scheduled_at", { ascending: true });
    if (error) toast.error(error.message);
    const list = data ?? [];
    const ids = [...new Set(list.map((r: any) => r.patient_user_id))];
    let names: Record<string, any> = {};
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name, phone").in("user_id", ids);
      (profs ?? []).forEach((p) => { names[p.user_id] = p; });
    }
    setRows(list.map((r: any) => ({ ...r, patient: names[r.patient_user_id] })));
    onCountChange?.(list.filter((r: any) => r.status === "pending").length);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [hospitalId]);

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("hospital_appointments").update({ status: status as any }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Appointment ${status}`);
    load();
  };

  if (loading) return <Card className="p-8 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></Card>;

  if (!rows.length) {
    return (
      <Card className="p-8 text-center text-muted-foreground text-sm">
        No appointment requests yet. Set weekly hours for your doctors so patients can book.
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <Card key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-medium truncate flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-primary shrink-0" />
              {drName(r.hospital_doctor_submissions?.full_name)}
              <Badge className={tone[r.status]}>{r.status}</Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {new Date(r.scheduled_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
            </div>
            <div className="text-xs text-muted-foreground">
              Patient: {r.patient?.full_name ?? "Patient"}{r.patient?.phone ? ` · ${r.patient.phone}` : ""}
            </div>
            {r.reason && <div className="text-sm mt-1">{r.reason}</div>}
          </div>
          <div className="flex flex-wrap gap-2">
            {r.status === "pending" && (
              <Button size="sm" variant="hero" onClick={() => setStatus(r.id, "confirmed")}><Check className="w-4 h-4" /> Confirm</Button>
            )}
            {r.status === "confirmed" && (
              <Button size="sm" variant="soft" onClick={() => setStatus(r.id, "completed")}><CheckCheck className="w-4 h-4" /> Complete</Button>
            )}
            {r.status !== "cancelled" && r.status !== "completed" && (
              <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "cancelled")}><X className="w-4 h-4" /> Cancel</Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
};

export default HospitalAppointmentsCard;
