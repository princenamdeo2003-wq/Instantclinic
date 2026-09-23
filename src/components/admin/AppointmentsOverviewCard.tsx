import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, CalendarClock, UserRound } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

type Row = {
  id: string;
  scheduled_at: string;
  status: string;
  visit_type: string;
  token_number: number | null;
  reason: string | null;
  doctorName: string;
  doctorSpecialty: string | null;
  patientName: string;
  patientId: string;
  patientPhone: string | null;
};

const tone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-primary/10 text-primary",
  cancelled: "bg-destructive/10 text-destructive",
};

const AppointmentsOverviewCard = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const [{ data: appts, error }, { data: docs }, { data: pats }] = await Promise.all([
        supabase
          .from("appointments")
          .select("id, scheduled_at, status, visit_type, token_number, reason, doctor_id, patient_id")
          .order("scheduled_at", { ascending: false }),
        supabase.from("doctors").select("id, user_id, specialty"),
        supabase.from("patients").select("id, user_id"),
      ]);
      if (error) toast.error(error.message);

      const userIds = Array.from(
        new Set([...(docs ?? []).map((d) => d.user_id), ...(pats ?? []).map((p) => p.user_id)])
      );
      let profiles: Record<string, any> = {};
      if (userIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, full_name, phone")
          .in("user_id", userIds);
        (profs ?? []).forEach((p) => { profiles[p.user_id] = p; });
      }
      const docMap: Record<string, any> = {};
      (docs ?? []).forEach((d) => { docMap[d.id] = d; });
      const patMap: Record<string, any> = {};
      (pats ?? []).forEach((p) => { patMap[p.id] = p; });

      setRows(
        (appts ?? []).map((a) => {
          const d = docMap[a.doctor_id];
          const p = patMap[a.patient_id];
          return {
            id: a.id,
            scheduled_at: a.scheduled_at,
            status: a.status as string,
            visit_type: a.visit_type as string,
            token_number: a.token_number,
            reason: a.reason,
            doctorName: d ? profiles[d.user_id]?.full_name ?? "Unknown doctor" : "Unknown doctor",
            doctorSpecialty: d?.specialty ?? null,
            patientName: p ? profiles[p.user_id]?.full_name ?? "Unknown patient" : "Unknown patient",
            patientId: a.patient_id,
            patientPhone: p ? profiles[p.user_id]?.phone ?? null : null,
          };
        })
      );
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.doctorName, r.patientName, r.status, r.visit_type, r.doctorSpecialty ?? ""].join(" ").toLowerCase().includes(term)
    );
  }, [rows, q]);

  const treated = useMemo(() => {
    const map: Record<string, { name: string; phone: string | null; count: number; last: string; doctors: Set<string> }> = {};
    filtered
      .filter((r) => r.status === "completed")
      .forEach((r) => {
        const entry = map[r.patientId] ?? { name: r.patientName, phone: r.patientPhone, count: 0, last: r.scheduled_at, doctors: new Set<string>() };
        entry.count += 1;
        entry.doctors.add(r.doctorName);
        if (new Date(r.scheduled_at) > new Date(entry.last)) entry.last = r.scheduled_at;
        map[r.patientId] = entry;
      });
    return Object.entries(map)
      .map(([id, v]) => ({ id, ...v, doctors: Array.from(v.doctors) }))
      .sort((a, b) => new Date(b.last).getTime() - new Date(a.last).getTime());
  }, [filtered]);

  if (loading) return <Card className="p-8 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></Card>;

  return (
    <div className="space-y-4">
      <Input placeholder="Search by doctor, patient or status…" value={q} onChange={(e) => setQ(e.target.value)} />

      <Tabs defaultValue="appointments">
        <TabsList>
          <TabsTrigger value="appointments">
            All appointments <Badge variant="secondary" className="ml-2">{filtered.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="treated">
            Patients treated <Badge variant="secondary" className="ml-2">{treated.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appointments" className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No appointments found.</Card>
          ) : (
            filtered.map((r) => (
              <Card key={r.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium flex flex-wrap items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-primary shrink-0" />
                    Dr. {r.doctorName}
                    <Badge className={tone[r.status]}>{r.status}</Badge>
                    <Badge variant="outline">{r.visit_type}</Badge>
                    {r.token_number ? <Badge variant="secondary">Token {r.token_number}</Badge> : null}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {format(new Date(r.scheduled_at), "MMM d, yyyy · h:mm a")}
                    {r.doctorSpecialty ? ` · ${r.doctorSpecialty}` : ""}
                  </div>
                  <div className="text-sm mt-1">Patient: {r.patientName}{r.patientPhone ? ` · ${r.patientPhone}` : ""}</div>
                  {r.reason && <div className="text-sm text-muted-foreground mt-1">{r.reason}</div>}
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="treated" className="mt-4 space-y-3">
          {treated.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No completed consultations yet.</Card>
          ) : (
            treated.map((t) => (
              <Card key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-hero text-primary-foreground grid place-items-center shrink-0">
                    <UserRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{t.name}{t.phone ? ` · ${t.phone}` : ""}</div>
                    <div className="text-xs text-muted-foreground">
                      Treated by {t.doctors.map((d) => `Dr. ${d}`).join(", ")}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Last visit {format(new Date(t.last), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>
                <Badge variant="secondary">{t.count} visit{t.count > 1 ? "s" : ""}</Badge>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AppointmentsOverviewCard;
