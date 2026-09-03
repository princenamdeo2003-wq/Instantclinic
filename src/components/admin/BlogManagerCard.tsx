import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Plus, Pencil, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { BLOG_CATEGORIES, type BlogFAQ, type BlogPost, estimateReadingTime } from "@/lib/blog";

const empty = (): Partial<BlogPost> => ({
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  featured_image: "",
  category: "General Medicine",
  focus_keyword: "",
  meta_title: "",
  meta_description: "",
  faqs: [],
  author_name: "Dr. Prince Namdeo MBBS",
  author_credentials: "MBBS",
  reading_time: 5,
  published: false,
});

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");

const BlogManagerCard = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState<Partial<BlogPost>>(empty());

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setPosts((data ?? []) as unknown as BlogPost[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setDraft(empty()); setOpen(true); };
  const openEdit = (p: BlogPost) => { setDraft({ ...p, faqs: p.faqs ?? [] }); setOpen(true); };

  const onTitleChange = (v: string) => {
    setDraft((d) => ({
      ...d,
      title: v,
      slug: d.slug ? d.slug : slugify(v),
      meta_title: d.meta_title ? d.meta_title : `${v} | Instant Clinic`,
    }));
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("blog-images").upload(path, file, {
        cacheControl: "31536000",
        upsert: false,
        contentType: file.type,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("blog-images").getPublicUrl(path);
      setDraft((d) => ({ ...d, featured_image: data.publicUrl }));
      toast.success("Image uploaded");
    } catch (e: any) {
      toast.error(e?.message ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const addFaq = () =>
    setDraft((d) => ({ ...d, faqs: [...(d.faqs ?? []), { question: "", answer: "" }] }));

  const updateFaq = (i: number, patch: Partial<BlogFAQ>) =>
    setDraft((d) => {
      const arr = [...(d.faqs ?? [])];
      arr[i] = { ...arr[i], ...patch };
      return { ...d, faqs: arr };
    });

  const removeFaq = (i: number) =>
    setDraft((d) => ({ ...d, faqs: (d.faqs ?? []).filter((_, idx) => idx !== i) }));

  const save = async () => {
    if (!draft.title?.trim() || !draft.slug?.trim() || !draft.content?.trim()) {
      toast.error("Title, slug and content are required");
      return;
    }
    setSaving(true);
    const reading = draft.reading_time && draft.reading_time > 0
      ? draft.reading_time
      : estimateReadingTime(draft.content ?? "");
    const payload = {
      slug: slugify(draft.slug),
      title: draft.title.trim(),
      excerpt: draft.excerpt?.trim() || null,
      content: draft.content ?? "",
      featured_image: draft.featured_image?.trim() || null,
      category: draft.category ?? "General Medicine",
      focus_keyword: draft.focus_keyword?.trim() || null,
      meta_title: draft.meta_title?.trim() || null,
      meta_description: draft.meta_description?.trim() || null,
      faqs: (draft.faqs ?? []).filter((f) => f.question.trim() && f.answer.trim()),
      author_name: draft.author_name?.trim() || "Dr. Prince Namdeo MBBS",
      author_credentials: draft.author_credentials?.trim() || null,
      reading_time: reading,
      published: !!draft.published,
      published_at: draft.published
        ? (draft.published_at ?? new Date().toISOString())
        : null,
    };

    const { error } = draft.id
      ? await supabase.from("blog_posts").update(payload).eq("id", draft.id)
      : await supabase.from("blog_posts").insert(payload);

    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(draft.id ? "Article updated" : "Article created");
    setOpen(false);
    load();
  };

  const togglePublish = async (p: BlogPost) => {
    const willPublish = !p.published;
    const { error } = await supabase
      .from("blog_posts")
      .update({
        published: willPublish,
        published_at: willPublish ? (p.published_at ?? new Date().toISOString()) : null,
      })
      .eq("id", p.id);
    if (error) toast.error(error.message);
    else { toast.success(willPublish ? "Published" : "Unpublished"); load(); }
  };

  const remove = async (p: BlogPost) => {
    const { error } = await supabase.from("blog_posts").delete().eq("id", p.id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); load(); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-semibold">Blog manager</h3>
          <p className="text-sm text-muted-foreground">Create and publish SEO-optimized medical articles.</p>
        </div>
        <Button onClick={openNew}><Plus className="w-4 h-4" /> New article</Button>
      </div>

      {loading ? (
        <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : posts.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">No articles yet. Create your first one.</Card>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <Card key={p.id} className="p-4 flex flex-wrap items-center gap-4">
              <div className="w-20 h-14 rounded-md overflow-hidden bg-secondary shrink-0">
                {p.featured_image && <img src={p.featured_image} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{p.title}</div>
                <div className="text-xs text-muted-foreground truncate">/blog/{p.slug}</div>
                <div className="text-xs mt-1 flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary">{p.category}</Badge>
                  <Badge variant={p.published ? "default" : "outline"}>{p.published ? "Published" : "Draft"}</Badge>
                  <span className="text-muted-foreground">{p.reading_time} min</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => togglePublish(p)}>
                  {p.published ? "Unpublish" : "Publish"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEdit(p)}><Pencil className="w-4 h-4" /></Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive"><Trash2 className="w-4 h-4" /></Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this article?</AlertDialogTitle>
                      <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove(p)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft.id ? "Edit article" : "New article"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label>Title *</Label>
              <Input value={draft.title ?? ""} onChange={(e) => onTitleChange(e.target.value)} placeholder="Early Symptoms of Diabetes You Shouldn't Ignore" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label>Slug * (URL)</Label>
                <Input value={draft.slug ?? ""} onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })} placeholder="early-symptoms-of-diabetes" />
              </div>
              <div className="grid gap-1.5">
                <Label>Category</Label>
                <select
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                >
                  {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label>Featured image</Label>
              <div className="flex flex-wrap items-center gap-3">
                {draft.featured_image && (
                  <img src={draft.featured_image} alt="" className="w-32 h-20 object-cover rounded-md" />
                )}
                <label className="inline-flex items-center gap-2 px-3 h-10 rounded-md border border-input cursor-pointer hover:bg-secondary text-sm">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload image
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); }} />
                </label>
                {draft.featured_image && (
                  <Button variant="ghost" size="sm" onClick={() => setDraft({ ...draft, featured_image: "" })}><X className="w-4 h-4" /> Clear</Button>
                )}
              </div>
              <Input className="mt-1" placeholder="…or paste image URL" value={draft.featured_image ?? ""} onChange={(e) => setDraft({ ...draft, featured_image: e.target.value })} />
            </div>

            <div className="grid gap-1.5">
              <Label>Excerpt</Label>
              <Textarea rows={2} value={draft.excerpt ?? ""} onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })} placeholder="One-sentence summary that appears in cards." />
            </div>

            <div className="grid gap-1.5">
              <Label>Content * (Markdown: use ## H2, ### H3, - bullets)</Label>
              <Textarea rows={14} value={draft.content ?? ""} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder="## What is diabetes?\n\nDiabetes is…" className="font-mono text-sm" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="grid gap-1.5">
                <Label>Focus keyword</Label>
                <Input value={draft.focus_keyword ?? ""} onChange={(e) => setDraft({ ...draft, focus_keyword: e.target.value })} placeholder="early symptoms of diabetes" />
              </div>
              <div className="grid gap-1.5">
                <Label>Reading time (min)</Label>
                <Input type="number" min={1} value={draft.reading_time ?? 5} onChange={(e) => setDraft({ ...draft, reading_time: Number(e.target.value) || 1 })} />
              </div>
              <div className="grid gap-1.5">
                <Label>Author</Label>
                <Input value={draft.author_name ?? ""} onChange={(e) => setDraft({ ...draft, author_name: e.target.value })} />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label>SEO meta title (≤60 chars)</Label>
              <Input value={draft.meta_title ?? ""} onChange={(e) => setDraft({ ...draft, meta_title: e.target.value })} maxLength={70} />
            </div>
            <div className="grid gap-1.5">
              <Label>SEO meta description (≤160 chars)</Label>
              <Textarea rows={2} value={draft.meta_description ?? ""} onChange={(e) => setDraft({ ...draft, meta_description: e.target.value })} maxLength={170} />
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>FAQ section</Label>
                <Button type="button" size="sm" variant="outline" onClick={addFaq}><Plus className="w-4 h-4" /> Add FAQ</Button>
              </div>
              {(draft.faqs ?? []).map((f, i) => (
                <Card key={i} className="p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input placeholder="Question" value={f.question} onChange={(e) => updateFaq(i, { question: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeFaq(i)}><X className="w-4 h-4" /></Button>
                  </div>
                  <Textarea rows={2} placeholder="Answer" value={f.answer} onChange={(e) => updateFaq(i, { answer: e.target.value })} />
                </Card>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2">
                <Switch checked={!!draft.published} onCheckedChange={(v) => setDraft({ ...draft, published: v })} />
                <Label>Published</Label>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={save} disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save article
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BlogManagerCard;
