import { drName } from "@/lib/doctorName";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeftRight, CalendarClock, History, Loader2, UserRound } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { isAppointmentTransferEligible } from "@/lib/appointmentTransfers";
import TransferAppointmentDialog, { type DoctorOption } from "./TransferAppointmentDialog";

type Row = {
  id: string;
  scheduled_at: string;
  status: string;
  visit_type: string;
  token_number: number | null;
  reason: string | null;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string | null;
  patientName: string;
  patientId: string;
  patientPhone: string | null;
};

type TransferRow = {
  id: string;
  patientName: string;
  fromDoctorName: string;
  toDoctorName: string;
  previousScheduledAt: string;
  newScheduledAt: string;
  createdAt: string;
  note: string | null;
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
  const [transfers, setTransfers] = useState<TransferRow[]>([]);
  const [doctorOptions, setDoctorOptions] = useState<DoctorOption[]>([]);
  const [transferTarget, setTransferTarget] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    setLoading(true);
    const [
      { data: appts, error },
      { data: docs, error: doctorError },
      { data: pats, error: patientError },
      { data: transferData, error: transferError },
    ] = await Promise.all([
      supabase
        .from("appointments")
        .select("id, scheduled_at, status, visit_type, token_number, reason, doctor_id, patient_id")
        .order("scheduled_at", { ascending: false }),
      supabase.from("doctors").select("id, user_id, specialty, status, consultation_fee"),
      supabase.from("patients").select("id, user_id"),
      supabase
        .from("appointment_transfers")
        .select("id, appointment_id, from_doctor_id, to_doctor_id, previous_scheduled_at, new_scheduled_at, note, created_at")
        .order("created_at", { ascending: false }),
    ]);

    if (error) toast.error(error.message);
    if (doctorError) toast.error(doctorError.message);
    if (patientError) toast.error(patientError.message);
    if (transferError) toast.error(transferError.message);

    const docsList = docs ?? [];
    const patsList = pats ?? [];
    const apptsList = appts ?? [];
    const userIds = Array.from(new Set([...docsList.map((d) => d.user_id), ...patsList.map((p) => p.user_id)]));
    const profiles: Record<string, { full_name: string | null; phone: string | null }> = {};

    if (userIds.length) {
      const { data: profs, error: profileError } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);
      if (profileError) toast.error(profileError.message);
      (profs ?? []).forEach((p) => { profiles[p.user_id] = p; });
    }

    const docMap: Record<string, (typeof docsList)[number]> = {};
    docsList.forEach((d) => { docMap[d.id] = d; });
    const patMap: Record<string, (typeof patsList)[number]> = {};
    patsList.forEach((p) => { patMap[p.id] = p; });
    const appointmentMap: Record<string, (typeof apptsList)[number]> = {};
    apptsList.forEach((a) => { appointmentMap[a.id] = a; });

    const doctorName = (doctorId: string) => {
      const doctor = docMap[doctorId];
      return doctor ? profiles[doctor.user_id]?.full_name ?? "Unknown doctor" : "Unknown doctor";
    };
    const patientName = (patientId: string) => {
      const patient = patMap[patientId];
      return patient ? profiles[patient.user_id]?.full_name ?? "Unknown patient" : "Unknown patient";
    };

    setRows(apptsList.map((a) => {
      const doctor = docMap[a.doctor_id];
      const patient = patMap[a.patient_id];
      return {
        id: a.id,
        scheduled_at: a.scheduled_at,
        status: a.status,
        visit_type: a.visit_type,
        token_number: a.token_number,
        reason: a.reason,
        doctorId: a.doctor_id,
        doctorName: doctorName(a.doctor_id),
        doctorSpecialty: doctor?.specialty ?? null,
        patientName: patientName(a.patient_id),
        patientId: a.patient_id,
        patientPhone: patient ? profiles[patient.user_id]?.phone ?? null : null,
      };
    }));

    setDoctorOptions(
      docsList
        .filter((doctor) => doctor.status === "approved")
        .map((doctor) => ({
          id: doctor.id,
          name: doctorName(doctor.id),
          specialty: doctor.specialty,
          consultationFee: doctor.consultation_fee,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );

    setTransfers((transferData ?? []).map((transfer) => ({
      id: transfer.id,
      patientName: patientName(appointmentMap[transfer.appointment_id]?.patient_id ?? ""),
      fromDoctorName: doctorName(transfer.from_doctor_id),
      toDoctorName: doctorName(transfer.to_doctor_id),
      previousScheduledAt: transfer.previous_scheduled_at,
      newScheduledAt: transfer.new_scheduled_at,
      createdAt: transfer.created_at,
      note: transfer.note,
    })));
    setNow(new Date());
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.doctorName, r.patientName, r.status, r.visit_type, r.doctorSpecialty ?? ""].join(" ").toLowerCase().includes(term)
    );
  }, [rows, q]);

  const needsTransfer = useMemo(
    () => filtered.filter((row) => isAppointmentTransferEligible(row.status, row.scheduled_at, now)),
    [filtered, now],
  );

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

  const appointmentCard = (row: Row) => {
    const transferable = isAppointmentTransferEligible(row.status, row.scheduled_at, now);
    return (
      <Card key={row.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium flex flex-wrap items-center gap-2">
            <CalendarClock className="w-4 h-4 text-primary shrink-0" />
            {drName(row.doctorName)}
            <Badge className={tone[row.status]}>{row.status}</Badge>
            <Badge variant="outline">{row.visit_type}</Badge>
            {row.token_number ? <Badge variant="secondary">Token {row.token_number}</Badge> : null}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {format(new Date(row.scheduled_at), "MMM d, yyyy · h:mm a")}
            {row.doctorSpecialty ? ` · ${row.doctorSpecialty}` : ""}
          </div>
          <div className="text-sm mt-1">Patient: {row.patientName}{row.patientPhone ? ` · ${row.patientPhone}` : ""}</div>
          {row.reason && <div className="text-sm text-muted-foreground mt-1">{row.reason}</div>}
          {transferable && (
            <p className="text-sm text-destructive mt-2">The doctor did not accept before the appointment time.</p>
          )}
        </div>
        {transferable && (
          <Button size="sm" onClick={() => setTransferTarget(row)}>
            <ArrowLeftRight /> Transfer
          </Button>
        )}
      </Card>
    );
  };

  if (loading) return <Card className="p-8 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></Card>;

  return (
    <div className="space-y-4">
      <Input placeholder="Search by doctor, patient or status…" value={q} onChange={(e) => setQ(e.target.value)} />

      <Tabs defaultValue="appointments">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="appointments">
            All appointments <Badge variant="secondary" className="ml-2">{filtered.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="needs-transfer">
            Needs transfer <Badge variant="secondary" className="ml-2">{needsTransfer.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="treated">
            Patients treated <Badge variant="secondary" className="ml-2">{treated.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="transfers">
            Transfer history <Badge variant="secondary" className="ml-2">{transfers.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appointments" className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No appointments found.</Card>
          ) : filtered.map(appointmentCard)}
        </TabsContent>

        <TabsContent value="needs-transfer" className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            Pending appointments whose scheduled time has passed. Choose a replacement doctor and a new future time.
          </p>
          {needsTransfer.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No missed pending appointments need transfer.</Card>
          ) : needsTransfer.map(appointmentCard)}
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
                      Treated by {t.doctors.map((d) => `${drName(d)}`).join(", ")}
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

        <TabsContent value="transfers" className="mt-4 space-y-3">
          {transfers.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No appointments have been transferred yet.</Card>
          ) : transfers.map((transfer) => (
            <Card key={transfer.id} className="p-4">
              <div className="font-medium flex items-center gap-2 flex-wrap">
                <History className="w-4 h-4 text-primary" />
                {transfer.patientName}: {drName(transfer.fromDoctorName)} <ArrowLeftRight className="w-4 h-4" /> {drName(transfer.toDoctorName)}
              </div>
              <p className="text-sm mt-2">
                New time: {format(new Date(transfer.newScheduledAt), "MMM d, yyyy · h:mm a")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Original time: {format(new Date(transfer.previousScheduledAt), "MMM d, yyyy · h:mm a")}
                {" · "}Transferred {format(new Date(transfer.createdAt), "MMM d, yyyy · h:mm a")}
              </p>
              {transfer.note && <p className="text-sm text-muted-foreground mt-2">Note: {transfer.note}</p>}
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {transferTarget && (
        <TransferAppointmentDialog
          appointment={{
            id: transferTarget.id,
            doctorId: transferTarget.doctorId,
            doctorName: transferTarget.doctorName,
            patientName: transferTarget.patientName,
            scheduledAt: transferTarget.scheduled_at,
          }}
          doctors={doctorOptions}
          onClose={() => setTransferTarget(null)}
          onTransferred={load}
        />
      )}
    </div>
  );
};

export default AppointmentsOverviewCard;
