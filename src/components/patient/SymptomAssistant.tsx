import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ClipboardList, Copy, Loader2, MessageCircleQuestion, Stethoscope } from "lucide-react";
import { toast } from "sonner";

interface Result {
  summary: string;
  keyPoints: string[];
  questions: string[];
  suggestedSpecialty: string;
  urgent: boolean;
  urgentReason: string;
}

const SymptomAssistant = () => {
  const [symptoms, setSymptoms] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const run = async () => {
    if (symptoms.trim().length < 10) return setError("Please describe your symptoms in a bit more detail.");
    setBusy(true);
    setError(null);
    const { data, error: fnError } = await supabase.functions.invoke("symptom-assistant", { body: { symptoms } });
    setBusy(false);
    if (fnError) {
      let msg = "Something went wrong. Please try again.";
      try {
        const body = await (fnError as { context?: Response }).context?.json();
        if (body?.error) msg = body.error;
      } catch { /* ignore */ }
      return setError(msg);
    }
    if (data?.error) return setError(data.error);
    setResult(data as Result);
  };

  const copy = () => {
    if (!result) return;
    const text = `Symptom summary:\n${result.summary}\n\n${result.keyPoints.map((k) => `• ${k}`).join("\n")}\n\nQuestions for my doctor:\n${result.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`;
    navigator.clipboard.writeText(text).then(() => toast.success("Copied — paste it into your appointment chat"));
  };

  const specialtySlug = result?.suggestedSpecialty?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="p-6 space-y-4">
        <div>
          <h2 className="font-display text-2xl">Prepare for your consultation</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Describe how you feel in your own words. Our AI-powered assistant will write a clear summary for your doctor and suggest questions to ask. It does not give a diagnosis.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sa-symptoms">Your symptoms</Label>
          <Textarea
            id="sa-symptoms"
            rows={6}
            maxLength={3000}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="e.g. Headache on the right side for 3 days, worse in the morning, some nausea, took paracetamol with little relief…"
          />
          <p className="text-xs text-muted-foreground text-right">{symptoms.length}/3000</p>
        </div>
        {error && (
          <div role="alert" className="text-sm text-destructive flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={run} disabled={busy}>Try again</Button>
          </div>
        )}
        <Button variant="hero" onClick={run} disabled={busy}>
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Summarising…</> : <>Summarise my symptoms</>}
        </Button>
      </Card>

      {result && (
        <>
          {result.urgent && (
            <Card className="p-5 border-destructive bg-destructive/10 flex gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-destructive">This may need urgent care</p>
                <p className="text-sm">{result.urgentReason} Please call 112 or go to the nearest emergency department now.</p>
              </div>
            </Card>
          )}
          <Card className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-xl flex items-center gap-2"><ClipboardList className="w-5 h-5 text-primary" /> Summary for your doctor</h3>
              <Button size="sm" variant="outline" onClick={copy}><Copy className="w-4 h-4" /> Copy</Button>
            </div>
            <p className="leading-relaxed">{result.summary}</p>
            {result.keyPoints.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {result.keyPoints.map((k, i) => <li key={i}>{k}</li>)}
              </ul>
            )}
            <div>
              <h3 className="font-display text-xl flex items-center gap-2 mb-3"><MessageCircleQuestion className="w-5 h-5 text-primary" /> Questions to ask</h3>
              <ol className="list-decimal pl-5 space-y-2">
                {result.questions.map((q, i) => <li key={i}>{q}</li>)}
              </ol>
            </div>
            {result.suggestedSpecialty && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t">
                <Stethoscope className="w-4 h-4 text-primary" />
                <span className="text-sm">Relevant doctor:</span>
                <Badge variant="secondary">{result.suggestedSpecialty}</Badge>
                <Button asChild size="sm" variant="soft">
                  <Link to={specialtySlug ? `/doctors/specialty/${specialtySlug}` : "/patient/doctors"}>Find a doctor</Link>
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">AI-generated to help you talk with your doctor. Not medical advice.</p>
          </Card>
        </>
      )}
    </div>
  );
};

export default SymptomAssistant;
