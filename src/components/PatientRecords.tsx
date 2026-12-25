import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Loader2, Upload, FileText, Pill, FlaskConical, File as FileIcon,
  Eye, Trash2, Plus, Image as ImageIcon, Paperclip, Download, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { resolveMime, getExt, isAllowed, friendlyUploadError, isLikelyPdf, MIN_PDF_BYTES } from "@/lib/uploads";

type Kind = "old_prescription" | "lab_report" | "medicine_photo" | "other";
type Doc = {
  id: string;
  patient_id: string;
  kind: Kind;
  label: string | null;
  notes: string | null;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

const KIND_META: Record<Kind, { label: string; icon: typeof FileText; tone: string }> = {
  old_prescription: { label: "Old prescription", icon: FileText, tone: "text-primary" },
  lab_report:       { label: "Lab report",       icon: FlaskConical, tone: "text-accent-foreground" },
  medicine_photo:   { label: "Medicine photo",   icon: Pill, tone: "text-primary" },
  other:            { label: "Other",            icon: FileIcon, tone: "text-muted-foreground" },
};

const ALLOWED_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const ALLOWED_EXT = ["pdf", "jpg", "jpeg", "png", "webp", "heic", "heif"];
const MAX_BYTES = 15 * 1024 * 1024;


/** Best-effort audit log; silently no-ops until the migration is applied. */
const logRecordAccess = async (
  userId: string | undefined,
  patientId: string | null,
  documentId: string,
  action: "view" | "download",
) => {
  if (!userId) return;
  try {
    await (supabase as any).from("record_access_log").insert({
      user_id: userId, patient_id: patientId, document_id: documentId, action,
    });
  } catch { /* audit table may not exist yet */ }
};

const formatSize = (n: number | null) => {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

export const PatientRecords = ({ patientId }: { patientId: string | null }) => {
  const { user } = useAuth();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewer, setViewer] = useState<{ doc: Doc; url: string } | null>(null);
  const [viewerLoading, setViewerLoading] = useState<string | null>(null);

  const load = async () => {
    if (!patientId) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("patient_documents")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setDocs((data ?? []) as Doc[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [patientId]);

  const handleView = async (d: Doc) => {
    setViewerLoading(d.id);
    const { data, error } = await supabase.storage
      .from("patient-documents")
      .createSignedUrl(d.file_path, 60 * 10);
    setViewerLoading(null);
    if (error || !data?.signedUrl) {
      toast.error(error?.message ?? "Could not open file");
      return;
    }
    setViewer({ doc: d, url: data.signedUrl });
    void logRecordAccess(user?.id, patientId, d.id, "view");
  };

  const handleDownload = async (d: Doc) => {
    const { data, error } = await supabase.storage
      .from("patient-documents")
      .download(d.file_path);
    if (error || !data) { toast.error(error?.message ?? "Download failed"); return; }
    void logRecordAccess(user?.id, patientId, d.id, "download");
    const ext = d.file_path.split(".").pop() || "bin";
    const fileName = `${(d.label || d.kind).replace(/[^a-z0-9-_]+/gi, "_")}.${ext}`;
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDelete = async (d: Doc) => {
    const { error: sErr } = await supabase.storage
      .from("patient-documents")
      .remove([d.file_path]);
    if (sErr) { toast.error(sErr.message); return; }
    const { error } = await supabase.from("patient_documents").delete().eq("id", d.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Record deleted");
    setDocs((prev) => prev.filter((x) => x.id !== d.id));
  };

  if (!patientId) {
    return (
      <Card className="p-8 text-center text-muted-foreground">
        Save your profile first to start uploading medical records.
      </Card>
    );
  }

  const counts = {
    all: docs.length,
    old_prescription: docs.filter((d) => d.kind === "old_prescription").length,
    lab_report: docs.filter((d) => d.kind === "lab_report").length,
    medicine_photo: docs.filter((d) => d.kind === "medicine_photo").length,
    other: docs.filter((d) => d.kind === "other").length,
  };

  const filtered = (kind: Kind | "all") =>
    kind === "all" ? docs : docs.filter((d) => d.kind === kind);

  const renderList = (kind: Kind | "all") => {
    const list = filtered(kind);
    if (loading) return <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />;
    if (list.length === 0) {
      return (
        <Card className="p-8 text-center text-muted-foreground">
          No records yet. Tap “Upload record” to add one.
        </Card>
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {list.map((d) => {
          const meta = KIND_META[d.kind];
          const Icon = meta.icon;
          const isImage = d.mime_type?.startsWith("image/");
          return (
            <Card key={d.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary grid place-items-center shrink-0">
                  {isImage ? <ImageIcon className={`w-5 h-5 ${meta.tone}`} /> : <Icon className={`w-5 h-5 ${meta.tone}`} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="text-[10px]">{meta.label}</Badge>
                    {d.size_bytes && (
                      <span className="text-[11px] text-muted-foreground">{formatSize(d.size_bytes)}</span>
                    )}
                  </div>
                  <div className="font-medium text-sm mt-1 truncate">
                    {d.label || meta.label}
                  </div>
                  {d.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.notes}</p>
                  )}
                  <div className="text-[11px] text-muted-foreground mt-1">
                    Added {format(new Date(d.created_at), "MMM d, yyyy")}
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <Button size="sm" variant="outline" onClick={() => handleView(d)} disabled={viewerLoading === d.id}>
                      {viewerLoading === d.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} View
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(d)}>
                      <Download className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this record?</AlertDialogTitle>
                          <AlertDialogDescription>
                            "{d.label || meta.label}" will be permanently removed. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(d)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">My medical records</h2>
          <p className="text-sm text-muted-foreground">
            Save old prescriptions, lab reports, and medicine photos in one secure place. Please note: once a doctor confirms your appointment, that doctor can view all your uploaded records and your health profile (such as allergies, chronic conditions and current medications) to treat you. Record views and downloads are logged.
          </p>
        </div>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger asChild>
            <Button variant="hero">
              <Plus className="w-4 h-4" /> Upload record
            </Button>
          </DialogTrigger>
          <UploadDialog
            patientId={patientId}
            userId={user!.id}
            onDone={() => { setUploadOpen(false); load(); }}
          />
        </Dialog>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="all">All <Badge variant="secondary" className="ml-2">{counts.all}</Badge></TabsTrigger>
          <TabsTrigger value="old_prescription">Prescriptions <Badge variant="secondary" className="ml-2">{counts.old_prescription}</Badge></TabsTrigger>
          <TabsTrigger value="lab_report">Lab reports <Badge variant="secondary" className="ml-2">{counts.lab_report}</Badge></TabsTrigger>
          <TabsTrigger value="medicine_photo">Medicines <Badge variant="secondary" className="ml-2">{counts.medicine_photo}</Badge></TabsTrigger>
          <TabsTrigger value="other">Other <Badge variant="secondary" className="ml-2">{counts.other}</Badge></TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-5">{renderList("all")}</TabsContent>
        <TabsContent value="old_prescription" className="mt-5">{renderList("old_prescription")}</TabsContent>
        <TabsContent value="lab_report" className="mt-5">{renderList("lab_report")}</TabsContent>
        <TabsContent value="medicine_photo" className="mt-5">{renderList("medicine_photo")}</TabsContent>
        <TabsContent value="other" className="mt-5">{renderList("other")}</TabsContent>
      </Tabs>

      <Dialog open={!!viewer} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-6">
              {viewer?.doc.label || (viewer && KIND_META[viewer.doc.kind].label)}
            </DialogTitle>
          </DialogHeader>
          {viewer && (
            <div className="space-y-3">
              <div className="rounded-lg overflow-hidden bg-secondary/40 border">
                {viewer.doc.mime_type?.startsWith("image/") ? (
                  <img
                    src={viewer.url}
                    alt={viewer.doc.label || "Medical record"}
                    className="w-full max-h-[70vh] object-contain bg-background"
                  />
                ) : viewer.doc.mime_type === "application/pdf" ? (
                  <iframe
                    src={viewer.url}
                    title="PDF preview"
                    className="w-full h-[70vh] bg-background"
                  />
                ) : (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Preview not available for this file type. Use download below.
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 justify-end">
                <Button variant="outline" size="sm" asChild>
                  <a href={viewer.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" /> Open in new tab
                  </a>
                </Button>
                <Button variant="hero" size="sm" onClick={() => handleDownload(viewer.doc)}>
                  <Download className="w-4 h-4" /> Download
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const UploadDialog = ({
  patientId, userId, onDone,
}: { patientId: string; userId: string; onDone: () => void }) => {
  const [kind, setKind] = useState<Kind>("old_prescription");
  const [label, setLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [retryPrompt, setRetryPrompt] = useState<{ reason: string } | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineInfo, setInlineInfo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onFile = (f: File | null) => {
    setInlineError(null);
    if (!f) { setFile(null); return; }
    if (f.size === 0) {
      setInlineError("This file appears to be empty. Please choose another.");
      toast.error("This file appears to be empty. Please choose another.");
      return;
    }
    if (f.size > MAX_BYTES) {
      setInlineError("File must be under 15 MB.");
      toast.error("File must be under 15 MB");
      return;
    }
    if (!isAllowed(f, ALLOWED_MIME, ALLOWED_EXT)) {
      setInlineError(`Only PDF or image files are allowed. Got: "${f.type || "unknown type"}" (${f.name}).`);
      toast.error("Only PDF or image files (JPG, PNG, WebP, HEIC) are allowed");
      return;
    }
    setFile(f);
    if (!label) setLabel(f.name.replace(/\.[^.]+$/, ""));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setInlineError(null);
    setInlineInfo(null);
    if (!file) {
      setInlineError("Choose a file to upload.");
      toast.error("Choose a file to upload");
      return;
    }
    setBusy(true);
    try {
      const ext = getExt(file) || "bin";
      const mime = resolveMime(file);
      const isPdf = ext === "pdf" || mime === "application/pdf";

      if (isPdf) {
        if (file.size < MIN_PDF_BYTES) {
          setFile(null);
          setRetryPrompt({ reason: "This PDF looks empty — your device may have handed off a placeholder before iCloud finished downloading it." });
          setBusy(false);
          return;
        }
        const ok = await isLikelyPdf(file);
        if (!ok) {
          setFile(null);
          setRetryPrompt({ reason: "This file doesn't look like a valid PDF. It may be a cloud placeholder or a partial download." });
          setBusy(false);
          return;
        }
      }

      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData?.user?.id) {
        throw new Error("You're signed out. Please sign in again to upload records.");
      }
      const authUid = authData.user.id;
      if (userId && userId !== authUid) {
        console.warn("[PatientRecords] prop userId does not match auth.uid()", { propUserId: userId, authUid });
      }

      const contentType = isPdf ? "application/pdf" : mime;
      const path = `${authUid}/${kind}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

      setInlineInfo("Uploading file…");
      const { error: upErr } = await supabase.storage
        .from("patient-documents")
        .upload(path, file, { contentType, upsert: false, cacheControl: "3600" });
      if (upErr) throw upErr;

      setInlineInfo("Saving record…");
      const { error } = await supabase.from("patient_documents").insert({
        patient_id: patientId,
        kind,
        label: label.trim() || null,
        notes: notes.trim() || null,
        file_path: path,
        mime_type: contentType,
        size_bytes: file.size,
      });
      if (error) throw error;

      setInlineInfo("Saved! Refreshing your records…");
      toast.success("Record saved");
      setKind("old_prescription"); setLabel(""); setNotes(""); setFile(null);
      onDone();
    } catch (e: any) {
      console.error("[PatientRecords] upload failed", e);
      const parts = [
        e?.message,
        e?.error_description,
        e?.error?.message,
        e?.error,
        e?.details,
        e?.hint,
        e?.statusCode ? `status ${e.statusCode}` : null,
        e?.status ? `status ${e.status}` : null,
      ]
        .filter((p) => typeof p === "string" && p.trim().length > 0)
        .filter((p, i, arr) => arr.indexOf(p) === i);
      let detail = parts.join(" · ");
      if (!detail) {
        try { detail = JSON.stringify(e); } catch { detail = String(e); }
      }
      const friendly = friendlyUploadError(e);
      const full = `${friendly}${detail ? ` — ${detail}` : ""}`;
      setInlineError(full);
      setInlineInfo(null);
      toast.error(full, { duration: 12000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>Upload medical record</DialogTitle>
        <p className="text-sm text-muted-foreground">
          Doctors with a confirmed appointment with you can view all your uploaded
          records and health profile. Views and downloads are logged.
        </p>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label>Type of record</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as Kind)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="old_prescription">Old prescription</SelectItem>
              <SelectItem value="lab_report">Lab report</SelectItem>
              <SelectItem value="medicine_photo">Medicine photo</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="label">Label</Label>
          <Input
            id="label" value={label} onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Blood test - Aug 2025" maxLength={120}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Notes (optional)</Label>
          <Textarea
            id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
            maxLength={500} placeholder="Anything important about this record"
          />
        </div>

        <div className="space-y-2">
          <Label>File</Label>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="application/pdf,image/*,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"
            onChange={(e) => {
              onFile(e.target.files?.[0] ?? null);
              e.currentTarget.value = "";
            }}
          />
          {file ? (
            <Card className="p-3 flex items-center gap-3">
              <Paperclip className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="text-sm min-w-0 flex-1">
                <div className="truncate">{file.name}</div>
                <div className="text-xs text-muted-foreground">{formatSize(file.size)}</div>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => setFile(null)}>Remove</Button>
            </Card>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full border-2 border-dashed border-input rounded-lg p-6 text-center hover:bg-secondary/50 transition-colors"
            >
              <Upload className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
              <div className="text-sm font-medium">Tap to choose a file</div>
              <div className="text-xs text-muted-foreground mt-1">PDF or image · up to 15 MB</div>
            </button>
          )}
        </div>

        {inlineInfo && !inlineError && (
          <div className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-foreground">
            {inlineInfo}
          </div>
        )}
        {inlineError && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive whitespace-pre-wrap break-words">
            <div className="font-medium mb-1">Upload failed</div>
            {inlineError}
          </div>
        )}

        <DialogFooter>
          <Button type="submit" variant="hero" disabled={busy || !file}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Save record
          </Button>
        </DialogFooter>
      </form>

      <AlertDialog open={!!retryPrompt} onOpenChange={(o) => !o && setRetryPrompt(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>PDF couldn't be verified</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <span className="block">{retryPrompt?.reason}</span>
              <span className="block font-medium text-foreground">To fix this on iPhone or iPad:</span>
              <span className="block">1. Open the <strong>Files</strong> app and tap the PDF once so it fully downloads from iCloud.</span>
              <span className="block">2. Tap the <strong>Share</strong> icon and choose this browser again.</span>
              <span className="block">3. Re-select the file below and tap Save.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setRetryPrompt(null);
                setTimeout(() => inputRef.current?.click(), 50);
              }}
            >
              Re-select PDF
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  );
};
