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

const HeroSymptomSlide = ({ onInteract }: { onInteract: () => void }) => {
  const [symptoms, setSymptoms] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const run = async () => {
    if (symptoms.trim().length < 10) return setError("Describe your symptoms in a bit more detail.");
    setBusy(true);
    setError(null);
    onInteract();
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
    <div
      className="absolute inset-0 bg-card flex flex-col p-5 lg:p-7 overflow-y-auto"
      onPointerDown={onInteract}
      onFocusCapture={onInteract}
    >
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <span className="text-xs font-semibold text-primary uppercase tracking-widest">AI Symptom Checker</span>
      </div>
      <h3 className="font-display text-xl lg:text-2xl font-semibold tracking-tight mb-1">
        Not sure which doctor to consult?
      </h3>
      <p className="text-xs text-muted-foreground mb-3">
        Describe your symptoms — AI suggests the right specialty. Not a diagnosis.
      </p>

      <Link to="/health-assistant" className="text-xs text-primary underline mb-3">Open full health assistant · हिन्दी / English</Link>

      <Textarea
        rows={3}
        maxLength={3000}
        value={symptoms}
        onChange={(e) => setSymptoms(e.target.value)}
        placeholder="e.g. Fever and sore throat since 2 days, body ache…"
        aria-label="Describe your symptoms"
        className="text-sm"
      />
      <div className="flex items-center justify-between gap-2 mt-2">
        <p className="text-[11px] text-muted-foreground">{symptoms.length}/3000 · Free</p>
        <Button size="sm" variant="hero" onClick={run} disabled={busy}>
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</> : "Check my symptoms"}
        </Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive mt-2">{error}</p>}

      {result && (
        <div className="mt-3 space-y-2 text-sm">
          {result.urgent && (
            <div className="rounded-xl border border-destructive bg-destructive/10 p-3 flex gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-xs">{result.urgentReason} Call 112 or go to the nearest emergency department now.</p>
            </div>
          )}
          <p className="leading-relaxed text-sm">{result.summary}</p>
          {result.suggestedSpecialty && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Stethoscope className="w-4 h-4 text-primary" />
              <Badge variant="secondary">{result.suggestedSpecialty}</Badge>
              <Button asChild size="sm" variant="soft">
                <Link to={specialtySlug ? `/doctors/specialty/${specialtySlug}` : "/doctors"}>Find a doctor</Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HeroSymptomSlide;
