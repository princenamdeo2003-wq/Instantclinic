import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, X } from "lucide-react";
import { toast } from "sonner";

const tone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-primary/10 text-primary",
  cancelled: "bg-destructive/10 text-destructive",
};

const PatientHospitalAppointments = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("hospital_appointments")
      .select("*, hospital_doctor_submissions(full_name, specialty), hospitals(name, city)")
      .eq("patient_user_id", user.id)
      .order("scheduled_at", { ascending: true });
    setRows(data ?? []);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user?.id]);

  const cancel = async (id: string) => {
    const { error } = await supabase.from("hospital_appointments").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Appointment cancelled");
    load();
  };

  if (!rows.length) return null;

  return (
    <section className="mt-8 space-y-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">Hospital & clinic appointments</h2>
      {rows.map((r) => (
        <Card key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-medium truncate flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary shrink-0" />
              {drName(r.hospital_doctor_submissions?.full_name)}
              <Badge className={tone[r.status]}>{r.status}</Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {new Date(r.scheduled_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
              {r.hospitals?.name ? ` · ${r.hospitals.name}` : ""}{r.hospitals?.city ? `, ${r.hospitals.city}` : ""}
            </div>
            {r.hospital_note && <div className="text-xs text-muted-foreground mt-1">Note: {r.hospital_note}</div>}
          </div>
          {r.status !== "cancelled" && r.status !== "completed" && (
            <Button size="sm" variant="outline" onClick={() => cancel(r.id)}><X className="w-4 h-4" /> Cancel</Button>
          )}
        </Card>
      ))}
    </section>
  );
};

export default PatientHospitalAppointments;
