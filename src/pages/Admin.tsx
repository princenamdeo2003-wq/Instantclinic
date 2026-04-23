import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, CheckCircle2, Pause, Play, Trash2, MapPin, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const Admin = () => {
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, suspended: 0, patients: 0, appointments: 0 });

  const load = async () => {
    setLoading(true);
    const [{ data: docs, error: docErr }, { count: pCount }, { count: aCount }] = await Promise.all([
      supabase.from("doctors").select("*").order("created_at", { ascending: false }),
      supabase.from("patients").select("*", { count: "exact", head: true }),
      supabase.from("appointments").select("*", { count: "exact", head: true }),
    ]);
    if (docErr) toast.error(docErr.message);
    const docsList = docs ?? [];
    const userIds = Array.from(new Set(docsList.map((d) => d.user_id)));
    let profilesMap: Record<string, any> = {};
    if (userIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name, email, phone")
        .in("user_id", userIds);
      (profs ?? []).forEach((p) => { profilesMap[p.user_id] = p; });
    }
    const list = docsList.map((d) => ({ ...d, profile: profilesMap[d.user_id] }));
    setDoctors(list);
    setStats({
      pending: list.filter((d) => d.status === "pending").length,
      approved: list.filter((d) => d.status === "approved").length,
      suspended: list.filter((d) => d.status === "suspended").length,
      patients: pCount ?? 0,
      appointments: aCount ?? 0,
    });
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: "approved" | "suspended" | "pending") => {
    const { error } = await supabase.from("doctors").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(`Doctor ${status}`); load(); }
  };

  const deleteDoctor = async (d: any) => {
    const { error } = await supabase.from("doctors").delete().eq("id", d.id);
    if (error) toast.error(error.message); else { toast.success("Doctor removed"); load(); }
  };

  const renderList = (status: "pending" | "approved" | "suspended") => {
    const list = doctors.filter((d) => d.status === status);
    if (list.length === 0) return <Card className="p-8 text-center text-muted-foreground">No {status} doctors.</Card>;
    return (
      <div className="space-y-3">
        {list.map((d) => (
          <Card key={d.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex gap-4 flex-1 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gradient-hero text-primary-foreground grid place-items-center shrink-0">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">Dr. {d.profile?.full_name}</div>
                  <div className="text-xs text-muted-foreground">{d.profile?.email}{d.profile?.phone ? ` · ${d.profile.phone}` : ""}</div>
                  <div className="text-sm mt-2">
                    <span className="font-medium">Reg #:</span> {d.registration_no}
                    {d.specialty && <> · <span className="font-medium">Specialty:</span> {d.specialty}</>}
                  </div>
                  <div className="text-sm text-muted-foreground">{d.qualifications}</div>
                  {d.address && (
                    <div className="text-xs text-muted-foreground mt-1 flex items-start gap-1">
                      <MapPin className="w-3 h-3 mt-0.5" /> {d.address}
                    </div>
                  )}
                  <div className="text-[11px] text-muted-foreground mt-2">
                    Submitted {format(new Date(d.created_at), "MMM d, yyyy")}
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                {status === "pending" && (
                  <Button size="sm" variant="hero" onClick={() => updateStatus(d.id, "approved")}>
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </Button>
                )}
                {status === "approved" && (
                  <Button size="sm" variant="outline" onClick={() => updateStatus(d.id, "suspended")}>
                    <Pause className="w-4 h-4" /> Suspend
                  </Button>
                )}
                {status === "suspended" && (
                  <Button size="sm" variant="hero" onClick={() => updateStatus(d.id, "approved")}>
                    <Play className="w-4 h-4" /> Reinstate
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive"><Trash2 className="w-4 h-4" /> Delete</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this doctor profile?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes Dr. {d.profile?.full_name}'s profile and all linked appointments and prescriptions.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteDoctor(d)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  const nav = [{ to: "/admin", label: "Doctors" }];

  return (
    <DashboardShell nav={nav} title="Admin console">
      {loading ? <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
            {[
              { l: "Pending", v: stats.pending, hl: stats.pending > 0 },
              { l: "Approved", v: stats.approved, hl: false },
              { l: "Suspended", v: stats.suspended, hl: false },
              { l: "Patients", v: stats.patients, hl: false },
              { l: "Appointments", v: stats.appointments, hl: false },
            ].map((s) => (
              <Card key={s.l} className={`p-5 ${s.hl ? "ring-2 ring-accent" : ""}`}>
                <div className="text-xs text-muted-foreground">{s.l}</div>
                <div className="font-display text-3xl font-semibold mt-1">{s.v}</div>
              </Card>
            ))}
          </div>

          <Tabs defaultValue="pending">
            <TabsList>
              <TabsTrigger value="pending">
                Pending {stats.pending > 0 && <Badge variant="default" className="ml-2 bg-accent text-accent-foreground">{stats.pending}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="suspended">Suspended</TabsTrigger>
            </TabsList>
            <TabsContent value="pending" className="mt-6">{renderList("pending")}</TabsContent>
            <TabsContent value="approved" className="mt-6">{renderList("approved")}</TabsContent>
            <TabsContent value="suspended" className="mt-6">{renderList("suspended")}</TabsContent>
          </Tabs>
        </>
      )}
    </DashboardShell>
  );
};

export default Admin;
