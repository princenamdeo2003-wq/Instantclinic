import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Loader2, Sparkles, Stethoscope } from "lucide-react";

interface Result {
  summary: string;
  keyPoints: string[];
  questions: string[];
  suggestedSpecialty: string;
  urgent: boolean;
  urgentReason: string;
}

const SymptomCheckerHome = () => {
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

  const specialtySlug = result?.suggestedSpecialty?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  return (
    <section aria-labelledby="symptom-checker-heading" className="py-16 lg:py-24 bg-muted/30">
      <div className="container max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary uppercase tracking-widest">
            <Sparkles className="w-4 h-4" /> AI Symptom Checker
          </span>
          <h2 id="symptom-checker-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3 mb-4">
            Not sure which doctor to consult?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Describe your symptoms in your own words. Our AI will summarise them, suggest the right
            specialty and prepare questions for your doctor. It does not give a diagnosis.
          </p>
        </div>

        <div className="bg-card border border-border/70 rounded-3xl shadow-elevated p-6 lg:p-8 space-y-4">
          <Textarea
            rows={4}
            maxLength={3000}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="e.g. Fever and sore throat since 2 days, body ache, no relief with paracetamol…"
            aria-label="Describe your symptoms"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{symptoms.length}/3000 · Free to use</p>
            <Button variant="hero" onClick={run} disabled={busy}>
              {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</> : <>Check my symptoms</>}
            </Button>
          </div>
          {error && (
            <div role="alert" className="text-sm text-destructive flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={run} disabled={busy}>Try again</Button>
            </div>
          )}
        </div>

        {result && (
          <div className="mt-6 space-y-4">
            {result.urgent && (
              <div className="rounded-2xl border border-destructive bg-destructive/10 p-5 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-destructive">This may need urgent care</p>
                  <p className="text-sm">{result.urgentReason} Please call 112 or go to the nearest emergency department now.</p>
                </div>
              </div>
            )}
            <div className="bg-card border border-border/70 rounded-3xl p-6 lg:p-8 space-y-5">
              <div>
                <h3 className="font-display text-xl mb-2">Summary</h3>
                <p className="leading-relaxed">{result.summary}</p>
                {result.keyPoints.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-sm mt-3">
                    {result.keyPoints.map((k, i) => <li key={i}>{k}</li>)}
                  </ul>
                )}
              </div>
              {result.questions.length > 0 && (
                <div>
                  <h3 className="font-display text-xl mb-2">Questions to ask your doctor</h3>
                  <ol className="list-decimal pl-5 space-y-2 text-sm">
                    {result.questions.map((q, i) => <li key={i}>{q}</li>)}
                  </ol>
                </div>
              )}
              {result.suggestedSpecialty && (
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border/60">
                  <Stethoscope className="w-4 h-4 text-primary" />
                  <span className="text-sm">Suggested specialty:</span>
                  <Badge variant="secondary">{result.suggestedSpecialty}</Badge>
                  <Button asChild size="sm" variant="soft">
                    <Link to={specialtySlug ? `/doctors/specialty/${specialtySlug}` : "/doctors"}>Find a doctor</Link>
                  </Button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">AI-generated to help you talk with your doctor. Not medical advice.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default SymptomCheckerHome;
