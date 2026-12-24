import { drName } from "@/lib/doctorName";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { labPath } from "@/lib/labSeo";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, Loader2, Plus, Trash2, Search, ExternalLink, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import ManualDoctorsCard from "@/components/hospital/ManualDoctorsCard";
import HospitalAppointmentsCard from "@/components/hospital/HospitalAppointmentsCard";

type Hospital = {
  id: string;
  owner_user_id: string;
  name: string;
  kind: string;
  description: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
  status: "pending" | "approved" | "suspended";
};

const emptyForm = {
  name: "",
  kind: "hospital",
  description: "",
  city: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  instagram_url: "",
  facebook_url: "",
  youtube_url: "",
};

const statusTone: Record<string, string> = {
  pending: "bg-secondary text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  suspended: "bg-destructive/10 text-destructive",
};

const Hospital = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({ ...emptyForm, kind: ["lab", "clinic", "hospital"].includes(searchParams.get("kind") ?? "") ? (searchParams.get("kind") as string) : "hospital" }));

  const [members, setMembers] = useState<any[]>([]);
  const [manualCount, setManualCount] = useState(0);
  const [pendingAppts, setPendingAppts] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const [posts, setPosts] = useState<any[]>([]);
  const [postUrl, setPostUrl] = useState("");
  const [postPlatform, setPostPlatform] = useState("instagram");
  const [postCaption, setPostCaption] = useState("");

  useEffect(() => {
    applySeo({
      title: "Hospital & Clinic Dashboard | InstantClinic",
      description: "Manage your hospital or clinic profile, doctors and social media posts on InstantClinic.",
      robots: "noindex, nofollow",
    });
  }, []);

  const loadHospital = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("hospitals")
      .select("*")
      .eq("owner_user_id", user.id)
      .maybeSingle();
    if (error) toast.error(error.message);
    if (data) {
      setHospital(data as Hospital);
      setForm({
        name: data.name ?? "",
        kind: data.kind ?? "hospital",
        description: data.description ?? "",
        city: data.city ?? "",
        address: data.address ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        website: data.website ?? "",
        instagram_url: data.instagram_url ?? "",
        facebook_url: data.facebook_url ?? "",
        youtube_url: data.youtube_url ?? "",
      });
    }
    setLoading(false);
  };

  const loadMembers = async (hospitalId: string) => {
    const { data } = await supabase
      .from("hospital_doctors")
      .select("id, doctor_id, doctors(id, specialty, qualifications, experience_years, user_id, status)")
      .eq("hospital_id", hospitalId)
      .order("created_at", { ascending: false });
    const rows = data ?? [];
    const userIds = rows.map((r: any) => r.doctors?.user_id).filter(Boolean);
    let names: Record<string, string> = {};
    if (userIds.length) {
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      (profs ?? []).forEach((p) => { names[p.user_id] = p.full_name ?? "Doctor"; });
    }
    setMembers(rows.map((r: any) => ({ ...r, name: names[r.doctors?.user_id] ?? "Doctor" })));
  };

  const loadPosts = async (hospitalId: string) => {
    const { data } = await supabase
      .from("hospital_social_posts")
      .select("*")
      .eq("hospital_id", hospitalId)
      .order("created_at", { ascending: false });
    setPosts(data ?? []);
  };

  useEffect(() => { loadHospital(); /* eslint-disable-next-line */ }, [user]);
  useEffect(() => {
    if (!hospital) return;
    loadMembers(hospital.id);
    loadPosts(hospital.id);
  }, [hospital?.id]);

  const saveProfile = async () => {
    if (!user) return;
    if (!form.name.trim()) { toast.error("Please enter a name"); return; }
    setSaving(true);
    const payload = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim() || null,
      city: form.city.trim() || null,
      address: form.address.trim() || null,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      website: form.website.trim() || null,
      instagram_url: form.instagram_url.trim() || null,
      facebook_url: form.facebook_url.trim() || null,
      youtube_url: form.youtube_url.trim() || null,
    };
    if (hospital) {
      const { error } = await supabase.from("hospitals").update(payload).eq("id", hospital.id);
      if (error) toast.error(error.message);
      else toast.success("Profile updated");
    } else {
      const { error } = await supabase.from("hospitals").insert({ ...payload, owner_user_id: user.id });
      if (error) toast.error(error.message);
      else toast.success("Registration submitted — awaiting admin approval");
    }
    setSaving(false);
    loadHospital();
  };

  const searchDoctors = async () => {
    setSearching(true);
    let q = supabase
      .from("doctors")
      .select("id, specialty, qualifications, experience_years, user_id, status")
      .eq("status", "approved")
      .limit(20);
    const { data } = await q;
    let rows = data ?? [];
    const userIds = rows.map((r) => r.user_id);
    let profs: any[] = [];
    if (userIds.length) {
      const { data: p } = await supabase.from("profiles").select("user_id, full_name, email").in("user_id", userIds);
      profs = p ?? [];
    }
    const term = query.trim().toLowerCase();
    const merged = rows.map((r) => {
      const p = profs.find((x) => x.user_id === r.user_id);
      return { ...r, name: p?.full_name ?? "Doctor", email: p?.email ?? "" };
    }).filter((r) =>
      !term ||
      r.name.toLowerCase().includes(term) ||
      (r.specialty ?? "").toLowerCase().includes(term) ||
      (r.email ?? "").toLowerCase().includes(term)
    );
    setResults(merged);
    setSearching(false);
  };

  const memberIds = useMemo(() => new Set(members.map((m) => m.doctor_id)), [members]);

  const addDoctor = async (doctorId: string) => {
    if (!hospital) return;
    const { error } = await supabase.from("hospital_doctors").insert({ hospital_id: hospital.id, doctor_id: doctorId });
    if (error) toast.error(error.message);
    else { toast.success("Doctor added"); loadMembers(hospital.id); }
  };

  const removeDoctor = async (rowId: string) => {
    if (!hospital) return;
    const { error } = await supabase.from("hospital_doctors").delete().eq("id", rowId);
    if (error) toast.error(error.message);
    else { toast.success("Doctor removed"); loadMembers(hospital.id); }
  };

  const addPost = async () => {
    if (!hospital) return;
    const url = postUrl.trim();
    if (!/^https?:\/\//i.test(url)) { toast.error("Enter a full post link starting with https://"); return; }
    const { error } = await supabase.from("hospital_social_posts").insert({
      hospital_id: hospital.id,
      url,
      platform: postPlatform,
      caption: postCaption.trim() || null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Post added");
      setPostUrl(""); setPostCaption("");
      loadPosts(hospital.id);
    }
  };

  const removePost = async (id: string) => {
    if (!hospital) return;
    const { error } = await supabase.from("hospital_social_posts").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Post removed"); loadPosts(hospital.id); }
  };

  const nav = [{ to: "/hospital", label: "Hospital" }];

  const profileForm = (
    <Card className="p-6 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="h-name">Name *</Label>
          <Input id="h-name" value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="City Care Hospital" />
        </div>
        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="hospital">Hospital</SelectItem>
              <SelectItem value="clinic">Clinic</SelectItem>
              <SelectItem value="lab">Diagnostic Lab</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-city">City</Label>
          <Input id="h-city" value={form.city} maxLength={80} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-phone">Phone</Label>
          <Input id="h-phone" value={form.phone} maxLength={20} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-email">Email</Label>
          <Input id="h-email" type="email" value={form.email} maxLength={255} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-web">Website</Label>
          <Input id="h-web" value={form.website} maxLength={255} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="h-addr">Address</Label>
        <Input id="h-addr" value={form.address} maxLength={255} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="h-desc">About</Label>
        <Textarea id="h-desc" rows={4} maxLength={1500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Facilities, departments, timings…" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="h-ig">Instagram profile</Label>
          <Input id="h-ig" value={form.instagram_url} maxLength={255} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} placeholder="https://instagram.com/…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-fb">Facebook page</Label>
          <Input id="h-fb" value={form.facebook_url} maxLength={255} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} placeholder="https://facebook.com/…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="h-yt">YouTube channel</Label>
          <Input id="h-yt" value={form.youtube_url} maxLength={255} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} placeholder="https://youtube.com/…" />
        </div>
      </div>
      <Button variant="hero" onClick={saveProfile} disabled={saving}>
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
        {hospital ? "Save changes" : "Submit registration"}
      </Button>
    </Card>
  );

  if (loading) {
    return (
      <DashboardShell nav={nav} title="Hospital / Clinic">
        <div className="grid place-items-center py-24"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      </DashboardShell>
    );
  }

  if (!hospital) {
    return (
      <DashboardShell nav={nav} title="Register hospital, clinic or lab">
        <div className="max-w-3xl space-y-6">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Register your hospital, clinic or lab</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Tell us about your facility. Our team reviews every registration before it goes live — you can add doctors and social posts right away.
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Questions? Email us at{" "}
              <a className="text-primary underline" href="mailto:instantclinic@instantclinic.online">
                instantclinic@instantclinic.online
              </a>
            </p>
          </div>
          {profileForm}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell nav={nav} title={hospital.name}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{hospital.name}</h1>
          <Badge className={statusTone[hospital.status]}>{hospital.status}</Badge>
          {hospital.status === "approved" && (
            <a href={hospital.kind === "lab" ? labPath(hospital.id, hospital.name) : `/h/${hospital.id}`} className="text-sm text-primary inline-flex items-center gap-1 hover:underline">
              View public page <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        {hospital.status === "pending" && (
          <Card className="p-4 flex items-start gap-3 bg-secondary/50">
            <ShieldCheck className="w-5 h-5 text-primary mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Your registration is under review. Once approved, your page and social posts become visible on InstantClinic.
            </p>
          </Card>
        )}

        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="doctors">Doctors ({members.length + manualCount})</TabsTrigger>
            <TabsTrigger value="appointments">Appointments{pendingAppts ? ` (${pendingAppts})` : ""}</TabsTrigger>
            <TabsTrigger value="social">Social posts ({posts.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="appointments" className="mt-6">
            <HospitalAppointmentsCard hospitalId={hospital.id} onCountChange={setPendingAppts} />
          </TabsContent>


          <TabsContent value="profile" className="mt-6">{profileForm}</TabsContent>

          <TabsContent value="doctors" className="mt-6 space-y-6">
            <Card className="p-6 space-y-4">
              <Label htmlFor="doc-search">Find a doctor to add</Label>
              <div className="flex gap-2">
                <Input id="doc-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, specialty or email" onKeyDown={(e) => e.key === "Enter" && searchDoctors()} />
                <Button variant="soft" onClick={searchDoctors} disabled={searching}>
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Search
                </Button>
              </div>
              <div className="space-y-2">
                {results.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{drName(d.name)}</div>
                      <div className="text-xs text-muted-foreground truncate">{d.specialty}{d.experience_years ? ` · ${d.experience_years} yrs` : ""}</div>
                    </div>
                    <Button size="sm" variant={memberIds.has(d.id) ? "ghost" : "hero"} disabled={memberIds.has(d.id)} onClick={() => addDoctor(d.id)}>
                      <Plus className="w-4 h-4" /> {memberIds.has(d.id) ? "Added" : "Add"}
                    </Button>
                  </div>
                ))}
                {!results.length && <p className="text-sm text-muted-foreground">Search to list verified doctors on InstantClinic.</p>}
              </div>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-medium">Our doctors</h2>
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{drName(m.name)}</div>
                    <div className="text-xs text-muted-foreground truncate">{m.doctors?.specialty}</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => removeDoctor(m.id)}>
                    <Trash2 className="w-4 h-4" /> Remove
                  </Button>
                </div>
              ))}
              {!members.length && <p className="text-sm text-muted-foreground">No doctors added yet.</p>}
            </Card>

            <ManualDoctorsCard hospitalId={hospital.id} onCountChange={setManualCount} />
          </TabsContent>

          <TabsContent value="social" className="mt-6 space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-medium">Add a social media post</h2>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3">
                <Select value={postPlatform} onValueChange={setPostPlatform}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Input value={postUrl} maxLength={500} onChange={(e) => setPostUrl(e.target.value)} placeholder="https://www.instagram.com/p/…" />
              </div>
              <Input value={postCaption} maxLength={200} onChange={(e) => setPostCaption(e.target.value)} placeholder="Short caption (optional)" />
              <Button variant="hero" onClick={addPost}><Plus className="w-4 h-4" /> Add post</Button>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-medium">Posts</h2>
              {posts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">{p.platform}</div>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary truncate block hover:underline">{p.url}</a>
                    {p.caption && <div className="text-xs text-muted-foreground truncate">{p.caption}</div>}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => removePost(p.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              ))}
              {!posts.length && (
                <p className="text-sm text-muted-foreground inline-flex items-center gap-2">
                  No posts yet — paste links to your Instagram, Facebook or YouTube posts.
                </p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardShell>
  );
};

export default Hospital;
