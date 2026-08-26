import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { JobPost } from "@/pages/Jobs";

type Draft = Partial<JobPost> & { published?: boolean };

const empty = (): Draft => ({
  title: "",
  college: "",
  location: "",
  post_type: "JR",
  specialty: "",
  stipend: "",
  last_date: "",
  apply_link: "",
  details: "",
  published: true,
});

const JobsManagerCard = () => {
  const [jobs, setJobs] = useState<(JobPost & { published: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty());

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("job_posts").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setJobs((data ?? []) as (JobPost & { published: boolean })[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!draft.title?.trim() || !draft.college?.trim()) {
      toast.error("Title and college are required");
      return;
    }
    setSaving(true);
    const payload = {
      title: draft.title!.trim(),
      college: draft.college!.trim(),
      location: draft.location || null,
      post_type: draft.post_type || "JR",
      specialty: draft.specialty || null,
      stipend: draft.stipend || null,
      last_date: draft.last_date ? draft.last_date : null,
      apply_link: draft.apply_link || null,
      details: draft.details || null,
      published: draft.published ?? true,
    };
    const { error } = draft.id
      ? await supabase.from("job_posts").update(payload).eq("id", draft.id)
      : await supabase.from("job_posts").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(draft.id ? "Vacancy updated" : "Vacancy added");
    setOpen(false);
    setDraft(empty());
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("job_posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Vacancy deleted");
    load();
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-semibold">Medical Vacancy (JR/SR/MO)</h3>
          <p className="text-sm text-muted-foreground">Notifications shown on the public Jobs page.</p>
        </div>
        <Button onClick={() => { setDraft(empty()); setOpen(true); }}>
          <Plus className="w-4 h-4" /> Add vacancy
        </Button>
      </div>

      {loading ? (
        <div className="py-10 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No vacancies posted yet.</p>
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-start justify-between gap-3 border rounded-lg p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{j.title}</span>
                  <Badge>{j.post_type}</Badge>
                  {!j.published && <Badge variant="secondary">Draft</Badge>}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {j.college}{j.location ? ` · ${j.location}` : ""}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" onClick={() => { setDraft({ ...j, last_date: j.last_date ?? "" }); setOpen(true); }}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => remove(j.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft.id ? "Edit vacancy" : "Add vacancy"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input value={draft.title ?? ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Junior Resident – General Medicine" />
            </div>
            <div>
              <Label>College / Hospital</Label>
              <Input value={draft.college ?? ""} onChange={(e) => setDraft({ ...draft, college: e.target.value })} placeholder="NSCB Medical College, Jabalpur" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Post type</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={draft.post_type ?? "JR"}
                  onChange={(e) => setDraft({ ...draft, post_type: e.target.value })}
                >
                  <option value="JR">JR</option>
                  <option value="SR">SR</option>
                  <option value="MO">MO</option>
                </select>
              </div>
              <div>
                <Label>Location</Label>
                <Input value={draft.location ?? ""} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Specialty</Label>
                <Input value={draft.specialty ?? ""} onChange={(e) => setDraft({ ...draft, specialty: e.target.value })} />
              </div>
              <div>
                <Label>Stipend</Label>
                <Input value={draft.stipend ?? ""} onChange={(e) => setDraft({ ...draft, stipend: e.target.value })} placeholder="₹65,000 / month" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Last date</Label>
                <Input type="date" value={draft.last_date ?? ""} onChange={(e) => setDraft({ ...draft, last_date: e.target.value })} />
              </div>
              <div>
                <Label>Notification link</Label>
                <Input value={draft.apply_link ?? ""} onChange={(e) => setDraft({ ...draft, apply_link: e.target.value })} placeholder="https://" />
              </div>
            </div>
            <div>
              <Label>Details</Label>
              <Textarea rows={4} value={draft.details ?? ""} onChange={(e) => setDraft({ ...draft, details: e.target.value })} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={draft.published ?? true} onCheckedChange={(v) => setDraft({ ...draft, published: v })} />
              <span className="text-sm">Published</span>
            </div>
            <Button onClick={save} disabled={saving} className="w-full">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save vacancy
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default JobsManagerCard;
