import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Loader2, FileText, Pill, FlaskConical, File as FileIcon,
  Eye, Image as ImageIcon, Download, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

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
type PatientInfo = {
  full_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  current_medications: string | null;
};

const KIND_META: Record<Kind, { label: string; icon: typeof FileText; tone: string }> = {
  old_prescription: { label: "Old prescription", icon: FileText, tone: "text-primary" },
  lab_report:       { label: "Lab report",       icon: FlaskConical, tone: "text-accent-foreground" },
  medicine_photo:   { label: "Medicine photo",   icon: Pill, tone: "text-primary" },
  other:            { label: "Other",            icon: FileIcon, tone: "text-muted-foreground" },
};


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

const calcAge = (dob: string | null) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(+d)) return null;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
};

export const PatientRecordsViewer = ({
  open, onOpenChange, patientId, patientUserId, patientName,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patientId: string;
  patientUserId?: string | null;
  patientName?: string | null;
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [info, setInfo] = useState<PatientInfo | null>(null);
  const [viewer, setViewer] = useState<{ doc: Doc; url: string } | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !patientId) return;
    setLoading(true);
    (async () => {
      const [{ data: dList, error: dErr }, { data: pat }] = await Promise.all([
        supabase
          .from("patient_documents")
          .select("*")
          .eq("patient_id", patientId)
          .order("created_at", { ascending: false }),
        supabase
          .from("patients")
          .select("date_of_birth, gender, blood_group, allergies, chronic_conditions, current_medications, user_id")
          .eq("id", patientId)
          .maybeSingle(),
      ]);
      if (dErr) toast.error(dErr.message);
      setDocs((dList ?? []) as Doc[]);

      let fullName: string | null = patientName ?? null;
      const uid = patientUserId ?? pat?.user_id ?? null;
      if (uid) {
        const { data: prof } = await supabase
          .from("profiles").select("full_name").eq("user_id", uid).maybeSingle();
        if (prof?.full_name) fullName = prof.full_name;
      }
      setInfo({
        full_name: fullName,
        date_of_birth: pat?.date_of_birth ?? null,
        gender: pat?.gender ?? null,
        blood_group: pat?.blood_group ?? null,
        allergies: pat?.allergies ?? null,
        chronic_conditions: pat?.chronic_conditions ?? null,
        current_medications: pat?.current_medications ?? null,
      });
      setLoading(false);
    })();
  }, [open, patientId, patientUserId, patientName]);

  const handleView = async (d: Doc) => {
    setOpening(d.id);
    const { data, error } = await supabase.storage
      .from("patient-documents")
      .createSignedUrl(d.file_path, 60 * 10);
    setOpening(null);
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

  const age = calcAge(info?.date_of_birth ?? null);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {info?.full_name ?? patientName ?? "Patient"} — profile & records
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="py-10 grid place-items-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-5">
              <Card className="p-4">
                <div className="flex flex-wrap gap-2 text-sm">
                  {age !== null && <Badge variant="secondary">{age} y</Badge>}
                  {info?.gender && <Badge variant="secondary">{info.gender}</Badge>}
                  {info?.blood_group && <Badge variant="secondary">Blood {info.blood_group}</Badge>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-sm">
                  <Field label="Allergies" value={info?.allergies} />
                  <Field label="Chronic conditions" value={info?.chronic_conditions} />
                  <Field label="Current medications" value={info?.current_medications} />
                </div>
              </Card>

              <div>
                <h3 className="font-display text-lg font-semibold mb-3">
                  Medical records <span className="text-muted-foreground text-sm">({docs.length})</span>
                </h3>
                {docs.length === 0 ? (
                  <Card className="p-6 text-center text-muted-foreground text-sm">
                    Patient hasn't uploaded any records.
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {docs.map((d) => {
                      const meta = KIND_META[d.kind];
                      const Icon = meta.icon;
                      const isImage = d.mime_type?.startsWith("image/");
                      return (
                        <Card key={d.id} className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-secondary grid place-items-center shrink-0">
                              {isImage
                                ? <ImageIcon className={`w-5 h-5 ${meta.tone}`} />
                                : <Icon className={`w-5 h-5 ${meta.tone}`} />}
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
                                <Button size="sm" variant="outline" onClick={() => handleView(d)} disabled={opening === d.id}>
                                  {opening === d.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} View
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => handleDownload(d)}>
                                  <Download className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
                  <img src={viewer.url} alt={viewer.doc.label || "Medical record"}
                    className="w-full max-h-[70vh] object-contain bg-background" />
                ) : viewer.doc.mime_type === "application/pdf" ? (
                  <iframe src={viewer.url} title="PDF preview"
                    className="w-full h-[70vh] bg-background" />
                ) : (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Preview not available. Use download below.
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
    </>
  );
};

const Field = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="text-sm">{value && value.trim() ? value : <span className="text-muted-foreground">—</span>}</div>
  </div>
);
