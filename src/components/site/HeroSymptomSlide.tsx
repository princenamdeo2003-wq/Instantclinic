import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Loader2, Sparkles, Stethoscope } from "lucide-react";
import { screenEmergency } from "../../../supabase/functions/_shared/health-safety";

interface Result {
  blocked?: boolean;
  triage?: { level: string; category?: string | null; message: string; action: string };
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
  const [consent, setConsent] = useState(false);
  // Client red-flag pre-screen (same shared module the server uses).
  const triage = screenEmergency({ symptoms: [symptoms] });
  const emergency = triage.level === "emergency" || result?.blocked || result?.urgent;
  const emergencyCategory = triage.category ?? result?.triage?.category ?? null;

  const run = async () => {
    if (triage.level === "emergency") return; // never send red-flag text to AI
    if (!consent) return setError("Please agree to AI processing before continuing.");
    if (symptoms.trim().length < 10) return setError("Describe your symptoms in a bit more detail.");
    setBusy(true);
    setError(null);
    onInteract();
    const { data, error: fnError } = await supabase.functions.invoke("symptom-assistant", { body: { symptoms, consent: true } });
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
        onChange={(e) => { setSymptoms(e.target.value); setResult(null); setError(null); }}
        placeholder="e.g. Fever and sore throat since 2 days, body ache…"
        aria-label="Describe your symptoms"
        className="text-sm"
      />
      {triage.level === "emergency" && (
        <div role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-3 flex gap-2 mt-2">
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs">{triage.message} {triage.action}{" "}
            <a href="tel:112" className="font-semibold underline">Call 112</a>
            {emergencyCategory === "suicidal" && <>{" · "}<a href="tel:14416" className="font-semibold underline">Call Tele-MANAS 14416</a></>}
          </p>
        </div>
      )}
      <label className="flex gap-2 text-[11px] items-start leading-relaxed mt-2">
        <input type="checkbox" className="mt-0.5 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        I agree to send these health details to AI for this check. Do not include names or phone numbers. Not a diagnosis — this tool cannot rule out serious illness.
      </label>
      <div className="flex items-center justify-between gap-2 mt-2">
        <p className="text-[11px] text-muted-foreground">{symptoms.length}/3000 · Free</p>
        <Button size="sm" variant="hero" onClick={run} disabled={busy || !consent || triage.level === "emergency"}>
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</> : "Check my symptoms"}
        </Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive mt-2">{error}</p>}

      {result && (
        <div className="mt-3 space-y-2 text-sm">
          {emergency ? (
            <div role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-3 flex gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-xs">{result.urgentReason || triage.message}{" "}
                <a href="tel:112" className="font-semibold underline">Call 112</a> or go to the nearest emergency department now.
                {emergencyCategory === "suicidal" && <>{" "}<a href="tel:14416" className="font-semibold underline">Call Tele-MANAS 14416</a></>}
              </p>
            </div>
          ) : (<>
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
          </>)}
        </div>
      )}
    </div>
  );
};

export default HeroSymptomSlide;
