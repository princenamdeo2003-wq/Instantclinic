import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import SiteSettingsCard from "@/components/admin/SiteSettingsCard";
import BlogManagerCard from "@/components/admin/BlogManagerCard";
import SeoChecksCard from "@/components/admin/SeoChecksCard";
import JobsManagerCard from "@/components/admin/JobsManagerCard";
import HospitalsCard from "@/components/admin/HospitalsCard";
import HospitalDoctorSubmissionsCard from "@/components/admin/HospitalDoctorSubmissionsCard";
import AppointmentsOverviewCard from "@/components/admin/AppointmentsOverviewCard";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, CheckCircle2, Pause, Play, Trash2, MapPin, Stethoscope, Shield, UserPlus, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { fetchDoctorContacts } from "@/lib/doctorContact";

type AdminRow = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
};

const Admin = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [adminEmail, setAdminEmail] = useState("");
  const [promoting, setPromoting] = useState(false);
  const [stats, setStats] = useState({ pending: 0, approved: 0, suspended: 0, patients: 0, appointments: 0, admins: 0 });

  const load = async () => {
    setLoading(true);
    const [{ data: docs, error: docErr }, { count: pCount }, { count: aCount }, { data: roleRows, error: roleErr }] = await Promise.all([
      supabase.from("doctors").select("id, user_id, registration_no, specialty, experience_years, mci_verified, qualifications, address, status, created_at").order("created_at", { ascending: false }),
      supabase.from("patients").select("*", { count: "exact", head: true }),
      supabase.from("appointments").select("*", { count: "exact", head: true }),
      supabase.from("user_roles").select("user_id, created_at").eq("role", "admin").order("created_at", { ascending: true }),
    ]);
    if (docErr) toast.error(docErr.message);
    if (roleErr) toast.error(roleErr.message);

    const docsList = docs ?? [];
    const adminRoleRows = roleRows ?? [];
    const allUserIds = Array.from(new Set([
      ...docsList.map((d) => d.user_id),
      ...adminRoleRows.map((r) => r.user_id),
    ]));

    let profilesMap: Record<string, any> = {};
    if (allUserIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name, email, phone")
        .in("user_id", allUserIds);
      (profs ?? []).forEach((p) => { profilesMap[p.user_id] = p; });
    }

    // WhatsApp is admin-visible via RPC (not directly selectable post-migration).
    const contacts = await fetchDoctorContacts(docsList.map((d) => d.id));
    const list = docsList.map((d) => ({ ...d, whatsapp_phone: contacts.get(d.id)?.whatsapp_phone ?? null, profile: profilesMap[d.user_id] }));
    setDoctors(list);

    const adminList: AdminRow[] = adminRoleRows.map((r) => ({
      user_id: r.user_id,
      full_name: profilesMap[r.user_id]?.full_name ?? null,
      email: profilesMap[r.user_id]?.email ?? null,
      created_at: r.created_at,
    }));
    setAdmins(adminList);

    setStats({
      pending: list.filter((d) => d.status === "pending").length,
      approved: list.filter((d) => d.status === "approved").length,
      suspended: list.filter((d) => d.status === "suspended").length,
      patients: pCount ?? 0,
      appointments: aCount ?? 0,
      admins: adminList.length,
    });
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    import("@/lib/seo").then(({ applySeo }) =>
      applySeo({
        title: "Admin console — InstantClinic",
        description:
          "Verify doctors, manage admins and monitor platform activity from the InstantClinic admin console.",
        canonical: "https://www.instantclinic.online/admin",
        robots: "noindex, nofollow",
      })
    );
  }, []);

  const updateStatus = async (id: string, status: "approved" | "suspended" | "pending") => {
    const { error } = await supabase.from("doctors").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Doctor ${status}`);
    load();
    if (status === "approved") {
      // Tell search engines about the new profile straight away.
      const { data, error: pingErr } = await supabase.functions.invoke("indexnow-ping", {
        body: { doctorIds: [id] },
      });
      if (pingErr) console.error("indexnow-ping failed:", pingErr);
      else toast.success(`Submitted ${(data as any)?.count ?? 0} URLs to search engines`);
    }
  };


  const toggleMci = async (id: string, next: boolean) => {
    const { error } = await supabase.from("doctors").update({ mci_verified: next }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(next ? "Marked MCI verified" : "Removed MCI verified"); load(); }
  };

  const deleteDoctor = async (d: any) => {
    const { error } = await supabase.from("doctors").delete().eq("id", d.id);
    if (error) toast.error(error.message); else { toast.success("Doctor removed"); load(); }
  };

  const promoteToAdmin = async () => {
    const email = adminEmail.trim().toLowerCase();
    if (!email) { toast.error("Enter an email address"); return; }
    setPromoting(true);
    try {
      const { data: prof, error: pErr } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .ilike("email", email)
        .maybeSingle();
      if (pErr) throw pErr;
      if (!prof) {
        toast.error("No registered user found with that email. Ask them to sign up first.");
        return;
      }
      if (admins.some((a) => a.user_id === prof.user_id)) {
        toast.info("That user is already an admin.");
        return;
      }
      const { error: insErr } = await supabase
        .from("user_roles")
        .insert({ user_id: prof.user_id, role: "admin" });
      if (insErr) throw insErr;
      toast.success(`${prof.full_name ?? prof.email} is now an admin`);
      setAdminEmail("");
      load();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to promote user");
    } finally {
      setPromoting(false);
    }
  };

  const revokeAdmin = async (a: AdminRow) => {
    if (a.user_id === user?.id) { toast.error("You cannot remove your own admin role."); return; }
    if (admins.length <= 1) { toast.error("At least one admin must remain."); return; }
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", a.user_id)
      .eq("role", "admin");
    if (error) toast.error(error.message);
    else { toast.success("Admin access revoked"); load(); }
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
                  <div className="font-semibold">{drName(d.profile?.full_name)}</div>
                  <div className="text-xs text-muted-foreground">{d.profile?.email}{d.profile?.phone ? ` · ${d.profile.phone}` : ""}</div>
                  <div className="text-sm mt-2">
                    <span className="font-medium">Reg #:</span> {d.registration_no}
                    {d.specialty && <> · <span className="font-medium">Specialty:</span> {d.specialty}</>}
                    {d.experience_years ? <> · <span className="font-medium">Experience:</span> {d.experience_years}+ yrs</> : null}
                    {d.mci_verified && <> · <span className="text-primary font-medium">✓ MCI Verified</span></>}
                  </div>
                  <div className="text-sm text-muted-foreground">{d.qualifications}</div>
                  {d.whatsapp_phone && <div className="text-xs text-muted-foreground mt-1">WhatsApp: {d.whatsapp_phone}</div>}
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
                  <>
                    <Button
                      size="sm"
                      variant={d.mci_verified ? "outline" : "hero"}
                      onClick={() => toggleMci(d.id, !d.mci_verified)}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {d.mci_verified ? "Unverify MCI" : "Mark MCI Verified"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => updateStatus(d.id, "suspended")}>
                      <Pause className="w-4 h-4" /> Suspend
                    </Button>
                  </>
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
                        This permanently removes {drName(d.profile?.full_name)}'s profile and all linked appointments and prescriptions.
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

  const renderAdmins = () => (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <UserPlus className="w-4 h-4 text-primary" />
          <h3 className="font-semibold">Add a new admin</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Enter the email of an existing registered user to grant them full admin access.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="email"
            placeholder="user@example.com"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") promoteToAdmin(); }}
            disabled={promoting}
          />
          <Button onClick={promoteToAdmin} disabled={promoting || !adminEmail.trim()}>
            {promoting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
            Make admin
          </Button>
        </div>
      </Card>

      <div>
        <h3 className="font-semibold mb-3">Current admins ({admins.length})</h3>
        {admins.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">No admins yet.</Card>
        ) : (
          <div className="space-y-3">
            {admins.map((a) => {
              const isSelf = a.user_id === user?.id;
              const isLast = admins.length <= 1;
              return (
                <Card key={a.user_id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-hero text-primary-foreground grid place-items-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium flex items-center gap-2 flex-wrap">
                        <span className="truncate">{a.full_name ?? a.email ?? "Unknown user"}</span>
                        {isSelf && <Badge variant="secondary">You</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{a.email}</div>
                      <div className="text-[11px] text-muted-foreground">
                        Admin since {format(new Date(a.created_at), "MMM d, yyyy")}
                      </div>
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="outline" disabled={isSelf || isLast}>
                        <ShieldOff className="w-4 h-4" /> Revoke
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Revoke admin access?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {a.full_name ?? a.email} will lose access to the admin console. Their account stays active.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => revokeAdmin(a)}>Revoke</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const nav = [{ to: "/admin", label: "Admin" }];

  return (
    <DashboardShell nav={nav} title="Admin console">
      {loading ? <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-8">
            {[
              { l: "Pending", v: stats.pending, hl: stats.pending > 0 },
              { l: "Approved", v: stats.approved, hl: false },
              { l: "Suspended", v: stats.suspended, hl: false },
              { l: "Patients", v: stats.patients, hl: false },
              { l: "Appointments", v: stats.appointments, hl: false },
              { l: "Admins", v: stats.admins, hl: false },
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
              <TabsTrigger value="admins">
                Admins <Badge variant="secondary" className="ml-2">{stats.admins}</Badge>
              </TabsTrigger>
              <TabsTrigger value="appointments">Appointments</TabsTrigger>
              <TabsTrigger value="hospitals">Hospitals</TabsTrigger>
              <TabsTrigger value="hospital-doctors">Hospital doctors</TabsTrigger>
              <TabsTrigger value="site">Site</TabsTrigger>
              <TabsTrigger value="blog">Blog</TabsTrigger>
              <TabsTrigger value="jobs">Jobs</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
            </TabsList>
            <TabsContent value="pending" className="mt-6">{renderList("pending")}</TabsContent>
            <TabsContent value="approved" className="mt-6">{renderList("approved")}</TabsContent>
            <TabsContent value="suspended" className="mt-6">{renderList("suspended")}</TabsContent>
            <TabsContent value="admins" className="mt-6">{renderAdmins()}</TabsContent>
            <TabsContent value="appointments" className="mt-6"><AppointmentsOverviewCard /></TabsContent>
            <TabsContent value="hospitals" className="mt-6"><HospitalsCard /></TabsContent>
            <TabsContent value="hospital-doctors" className="mt-6"><HospitalDoctorSubmissionsCard /></TabsContent>
            <TabsContent value="site" className="mt-6"><SiteSettingsCard /></TabsContent>
            <TabsContent value="blog" className="mt-6"><BlogManagerCard /></TabsContent>
            <TabsContent value="jobs" className="mt-6"><JobsManagerCard /></TabsContent>
            <TabsContent value="seo" className="mt-6"><SeoChecksCard /></TabsContent>
          </Tabs>
        </>
      )}
    </DashboardShell>
  );
};

export default Admin;
