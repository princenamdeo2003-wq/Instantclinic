import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, TicketCheck, ChevronRight, RotateCcw, Users } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

type QueueAppt = {
  id: string;
  scheduled_at: string;
  token_number: number | null;
  status: string;
  patient_id: string;
  patient_name?: string;
};

function todayIST(): string {
  // YYYY-MM-DD in Asia/Kolkata
  const d = new Date();
  const ist = new Date(d.getTime() + (330 - d.getTimezoneOffset()) * 60000);
  return ist.toISOString().slice(0, 10);
}

function isSameISTDate(iso: string, ymd: string) {
  const d = new Date(iso);
  const ist = new Date(d.getTime() + (330 - d.getTimezoneOffset()) * 60000);
  return ist.toISOString().slice(0, 10) === ymd;
}

/** DOCTOR view: full queue for today with "Call next" and reset. */
export function DoctorTokenQueue() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [current, setCurrent] = useState<number>(0);
  const [queueDate, setQueueDate] = useState<string | null>(null);
  const [appts, setAppts] = useState<QueueAppt[]>([]);
  const [busy, setBusy] = useState(false);
  const today = todayIST();

  const load = async (uid: string) => {
    const { data: doc } = await supabase
      .from("doctors")
      .select("id, current_serving_token, queue_date")
      .eq("user_id", uid)
      .maybeSingle();
    if (!doc) { setLoading(false); return; }
    setDoctorId(doc.id);
    setCurrent(doc.queue_date === today ? doc.current_serving_token ?? 0 : 0);
    setQueueDate(doc.queue_date);

    const start = `${today}T00:00:00+05:30`;
    const end = `${today}T23:59:59+05:30`;
    const { data: rows } = await supabase
      .from("appointments")
      .select("id, scheduled_at, token_number, status, patient_id")
      .eq("doctor_id", doc.id)
      .eq("visit_type", "clinic")
      .eq("status", "confirmed")
      .gte("scheduled_at", start)
      .lte("scheduled_at", end)
      .order("token_number", { ascending: true, nullsFirst: false });

    const list = (rows ?? []) as QueueAppt[];
    if (list.length) {
      const patientIds = Array.from(new Set(list.map((r) => r.patient_id)));
      const { data: pats } = await supabase
        .from("patients")
        .select("id, user_id")
        .in("id", patientIds);
      const userIds = (pats ?? []).map((p) => p.user_id);
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      const nameByUser = new Map((profs ?? []).map((p) => [p.user_id, p.full_name]));
      const nameByPatient = new Map((pats ?? []).map((p) => [p.id, nameByUser.get(p.user_id) ?? "Patient"]));
      for (const r of list) r.patient_name = nameByPatient.get(r.patient_id) ?? "Patient";
    }
    setAppts(list);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    load(user.id);
  }, [user]);

  // Realtime: react to appointment changes & doctor queue changes
  useEffect(() => {
    if (!doctorId) return;
    const ch = supabase
      .channel(`doctor-queue-${doctorId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments", filter: `doctor_id=eq.${doctorId}` },
        () => user && load(user.id))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "doctors", filter: `id=eq.${doctorId}` },
        (payload) => {
          const row = payload.new as { current_serving_token: number; queue_date: string | null };
          setCurrent(row.queue_date === today ? row.current_serving_token ?? 0 : 0);
          setQueueDate(row.queue_date);
        })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [doctorId, user, today]);

  const callNext = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("call_next_token");
    setBusy(false);
    if (error) return toast.error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    if (row?.current_serving != null) {
      toast.success(`Now serving token ${row.current_serving}`);
      // Fire-and-forget email notifications to the newly-called patient
      // and the patient two tokens ahead.
      supabase.functions.invoke("notify-token-progress").catch(() => {});
    }
  };

  const resetQueue = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("reset_token_queue");
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Queue reset");
  };

  const maxToken = appts.reduce((m, a) => Math.max(m, a.token_number ?? 0), 0);
  const waiting = Math.max(0, maxToken - current);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (!doctorId) return <Card className="p-8 text-muted-foreground">Complete your profile first.</Card>;

  return (
    <div className="space-y-5">
      <Card className="p-6 bg-gradient-hero text-primary-foreground border-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs uppercase tracking-wider opacity-80">Now serving · {format(new Date(), "EEE, MMM d")}</p>
            <p className="font-display text-6xl font-semibold leading-none mt-2">
              {current > 0 ? current : "—"}
            </p>
            <p className="text-sm opacity-90 mt-3 flex items-center gap-1.5">
              <Users className="w-4 h-4" /> {waiting} waiting · {maxToken} total
            </p>
          </div>
          <div className="flex flex-col gap-2 items-stretch">
            <Button onClick={callNext} disabled={busy || current >= maxToken} size="lg" variant="secondary" className="min-w-40">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ChevronRight className="w-4 h-4 mr-1" /> Call next</>}
            </Button>
            <Button onClick={resetQueue} disabled={busy} variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset
            </Button>
          </div>
        </div>
      </Card>

      {appts.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          <TicketCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
          No clinic-visit appointments confirmed for today.
        </Card>
      ) : (
        <div className="space-y-2">
          {appts.map((a) => {
            const tok = a.token_number ?? 0;
            const isServed = tok > 0 && tok < current;
            const isCurrent = tok === current && tok > 0;
            const isUpcoming = tok > current;
            return (
              <Card key={a.id} className={`p-4 flex items-center gap-4 ${isCurrent ? "border-primary border-2 bg-primary/5" : ""}`}>
                <div className={`w-12 h-12 rounded-xl grid place-items-center font-display text-xl font-semibold shrink-0 ${
                  isCurrent ? "bg-primary text-primary-foreground" :
                  isServed ? "bg-muted text-muted-foreground" :
                  "bg-secondary"
                }`}>
                  {a.token_number ?? "—"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{a.patient_name}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(a.scheduled_at), "h:mm a")}</p>
                </div>
                {isCurrent && <Badge>Serving</Badge>}
                {isServed && <Badge variant="outline">Done</Badge>}
                {isUpcoming && <Badge variant="secondary">Waiting</Badge>}
              </Card>
            );
          })}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Tokens are auto-assigned when you confirm a clinic-visit appointment. Patients see this queue update live.
      </p>
    </div>
  );
}

type PatientAppt = {
  id: string;
  scheduled_at: string;
  token_number: number | null;
  status: string;
  doctor_id: string;
};

/** PATIENT view: shows each of the patient's upcoming clinic appointments with live token status. */
export function PatientTokenTracker({ patientId }: { patientId: string | null }) {
  const [loading, setLoading] = useState(true);
  const [appts, setAppts] = useState<PatientAppt[]>([]);
  const [doctors, setDoctors] = useState<Record<string, { name: string; current: number; queue_date: string | null }>>({});

  const load = async () => {
    if (!patientId) { setLoading(false); return; }
    const nowIso = new Date().toISOString();
    const { data: rows } = await supabase
      .from("appointments")
      .select("id, scheduled_at, token_number, status, doctor_id")
      .eq("patient_id", patientId)
      .eq("visit_type", "clinic")
      .in("status", ["confirmed"])
      .gte("scheduled_at", new Date(Date.now() - 12 * 3600_000).toISOString())
      .order("scheduled_at", { ascending: true });
    const list = (rows ?? []) as PatientAppt[];
    setAppts(list);

    if (list.length) {
      const docIds = Array.from(new Set(list.map((a) => a.doctor_id)));
      const { data: docs } = await supabase
        .from("doctors")
        .select("id, user_id, current_serving_token, queue_date")
        .in("id", docIds);
      const userIds = (docs ?? []).map((d) => d.user_id);
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      const nameByUser = new Map((profs ?? []).map((p) => [p.user_id, p.full_name]));
      const map: typeof doctors = {};
      for (const d of docs ?? []) {
        map[d.id] = {
          name: nameByUser.get(d.user_id) ?? "Doctor",
          current: d.current_serving_token ?? 0,
          queue_date: d.queue_date,
        };
      }
      setDoctors(map);
    }
    setLoading(false);
    void nowIso;
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [patientId]);

  useEffect(() => {
    if (!patientId) return;
    const docIds = Object.keys(doctors);
    if (!docIds.length) return;
    const ch = supabase
      .channel(`patient-queue-${patientId}`)
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "doctors", filter: `id=in.(${docIds.join(",")})` },
        (payload) => {
          const row = payload.new as { id: string; current_serving_token: number; queue_date: string | null };
          setDoctors((prev) => prev[row.id]
            ? { ...prev, [row.id]: { ...prev[row.id], current: row.current_serving_token ?? 0, queue_date: row.queue_date } }
            : prev);
        })
      .on("postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `patient_id=eq.${patientId}` },
        () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId, Object.keys(doctors).join(",")]);

  const items = useMemo(() => appts.map((a) => {
    const doc = doctors[a.doctor_id];
    const day = a.scheduled_at.slice(0, 10);
    const isToday = doc && doc.queue_date === todayIST() && isSameISTDate(a.scheduled_at, todayIST());
    const current = isToday ? doc.current : 0;
    const my = a.token_number ?? 0;
    let ahead: number | null = null;
    if (my > 0) ahead = isToday ? Math.max(0, my - current - (current > 0 ? 1 : 0)) : my - 1;
    const status = my === 0 ? "pending" :
      isToday && current === my ? "serving" :
      isToday && current > my ? "done" :
      "waiting";
    return { a, doc, my, current, ahead, status, isToday, day };
  }), [appts, doctors]);

  if (loading) return null;
  if (!appts.length) return null;

  return (
    <Card className="p-5 border-primary/20 bg-primary/5">
      <div className="flex items-center gap-2 mb-4">
        <TicketCheck className="w-4 h-4 text-primary" />
        <h3 className="font-medium">Clinic-visit tokens</h3>
        <Badge variant="secondary" className="ml-auto text-[10px]">Live</Badge>
      </div>
      <div className="space-y-3">
        {items.map(({ a, doc, my, current, ahead, status, isToday }) => (
          <div key={a.id} className="flex items-center gap-4 p-3 rounded-lg bg-background border">
            <div className={`w-14 h-14 rounded-xl grid place-items-center font-display text-2xl font-semibold shrink-0 ${
              status === "serving" ? "bg-primary text-primary-foreground animate-pulse" :
              status === "done" ? "bg-muted text-muted-foreground" :
              "bg-secondary"
            }`}>
              {my || "—"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{drName(doc?.name ?? "—")}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(a.scheduled_at), "EEE, MMM d · h:mm a")}
              </p>
              {isToday ? (
                <p className="text-sm mt-1">
                  Now serving: <span className="font-semibold text-primary">{current > 0 ? current : "not started"}</span>
                  {ahead !== null && ahead > 0 && status === "waiting" && (
                    <span className="text-muted-foreground"> · {ahead} ahead of you</span>
                  )}
                  {status === "serving" && <span className="text-primary font-medium"> · It's your turn!</span>}
                  {status === "done" && <span className="text-muted-foreground"> · Token already called</span>}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">
                  Live tracking will begin on the visit day.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
