import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, ClipboardList, Copy, Languages, Loader2, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { reviewHealthIntake, type HealthIntake, type HealthLanguage, type HealthResult } from "@/lib/healthAssistant";
import { screenEmergency } from "../../../supabase/functions/_shared/health-safety";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const COPY = {
  en: { title: "Your health, understood better.", intro: "Organize your symptoms in Hindi or English and prepare for a doctor visit. AI suggestions are not a diagnosis.", symptoms: "Describe your symptoms", age: "Age (optional)", severity: "Severity (1 mild – 10 severe)", duration: "How long have you had these symptoms?", history: "Medical history (optional)", medications: "Current medicines (optional)", allergies: "Allergies (optional)", pregnancy: "Pregnant (if applicable)", consent: "I agree to send these health details to Lovable AI for this assessment. Do not include names, phone numbers or identifying information.", privacy: "This assistant does not save your intake or results to your patient records. Copy the summary if you want to share it with your doctor.", submit: "Review symptoms", reviewing: "Reviewing your symptoms…", writing: "Preparing your summary…", summary: "Summary for your doctor", possible: "Possible causes — not confirmed", questions: "Questions to clarify with your doctor", next: "Suggested next steps", gaps: "Information still needed", empty: "Your structured summary will appear here.", disclaimer: "Not a diagnosis. This tool cannot rule out serious illness. A qualified clinician must review any assessment.", emergency: "For severe chest pain, breathing difficulty, stroke symptoms, fainting, severe bleeding or immediate risk of self-harm: call 112 in India or go to the nearest emergency department. Do not wait for AI.", urgent: "Seek emergency care now", prompt: "Prompt clinician review recommended", copy: "Copy summary", copied: "Copied — share it with your doctor", copyError: "Could not copy. Please select the summary and copy it manually.", find: "Find a doctor", detail: "Please describe your symptoms in at least 10 characters.", agree: "Please agree to AI processing before continuing.", retry: "Try again", results: "Assessment", clear: "Clear details" },
  hi: { title: "आपकी सेहत को बेहतर समझें।", intro: "हिंदी या अंग्रेज़ी में लक्षण व्यवस्थित करें और डॉक्टर से मिलने की तैयारी करें। AI सुझाव निदान नहीं हैं।", symptoms: "अपने लक्षण लिखें", age: "उम्र (वैकल्पिक)", severity: "गंभीरता (1 कम – 10 अधिक)", duration: "लक्षण कब से हैं?", history: "पुरानी बीमारी (वैकल्पिक)", medications: "वर्तमान दवाएँ (वैकल्पिक)", allergies: "एलर्जी (वैकल्पिक)", pregnancy: "गर्भवती हैं (यदि लागू हो)", consent: "मैं इस आकलन के लिए स्वास्थ्य विवरण Lovable AI को भेजने की सहमति देता/देती हूँ। नाम, फोन नंबर या पहचान की जानकारी न लिखें।", privacy: "यह सहायक आपके विवरण या परिणाम मरीज़ रिकॉर्ड में सेव नहीं करता। डॉक्टर को भेजने के लिए सारांश कॉपी करें।", submit: "लक्षणों की समीक्षा करें", reviewing: "लक्षणों की समीक्षा हो रही है…", writing: "आपका सारांश तैयार हो रहा है…", summary: "डॉक्टर के लिए सारांश", possible: "संभावित कारण — पुष्टि नहीं", questions: "डॉक्टर से स्पष्ट करने वाले प्रश्न", next: "सुझाए गए अगले कदम", gaps: "अभी आवश्यक जानकारी", empty: "आपका व्यवस्थित सारांश यहाँ दिखाई देगा।", disclaimer: "यह निदान नहीं है। यह टूल गंभीर बीमारी को खारिज नहीं कर सकता। योग्य डॉक्टर की समीक्षा जरूरी है।", emergency: "गंभीर सीने में दर्द, सांस की तकलीफ, स्ट्रोक के लक्षण, बेहोशी, अधिक रक्तस्राव या खुद को नुकसान का तत्काल जोखिम हो तो भारत में 112 पर कॉल करें या निकटतम इमरजेंसी जाएँ। AI का इंतज़ार न करें।", urgent: "अभी आपातकालीन सहायता लें", prompt: "जल्दी डॉक्टर की समीक्षा जरूरी है", copy: "सारांश कॉपी करें", copied: "कॉपी हो गया — डॉक्टर को भेजें", copyError: "कॉपी नहीं हो पाया। सारांश चुनकर स्वयं कॉपी करें।", find: "डॉक्टर खोजें", detail: "कम से कम 10 अक्षरों में लक्षण लिखें।", agree: "आगे बढ़ने से पहले AI को विवरण भेजने की सहमति दें।", retry: "फिर कोशिश करें", results: "आकलन", clear: "विवरण मिटाएँ" },
};

export default function SymptomAssistant() {
  const [language, setLanguage] = useState<HealthLanguage>("en"); const t = COPY[language];
  const [symptoms, setSymptoms] = useState(""); const [age, setAge] = useState(""); const [severity, setSeverity] = useState("3");
  const [duration, setDuration] = useState(""); const [history, setHistory] = useState(""); const [medications, setMedications] = useState(""); const [allergies, setAllergies] = useState("");
  const [pregnancy, setPregnancy] = useState(false); const [consent, setConsent] = useState(false);
  const [result, setResult] = useState<HealthResult | null>(null); const [error, setError] = useState(""); const [stage, setStage] = useState("reviewing");
  const mutation = useMutation({ mutationFn: (intake: HealthIntake) => reviewHealthIntake(intake, setStage), onSuccess: setResult, onError: (e: Error) => setError(e.message) });
  const triage = screenEmergency({ symptoms: [symptoms, history, duration, medications, allergies], age: age === "" ? undefined : Number(age), severity: Number(severity), pregnancy }, language);
  const emergency = triage.level === "emergency" || result?.blocked || result?.assessment?.urgent;
  const emergencyCategory = triage.category ?? result?.triage.category ?? null;
  const emergencySignature = emergency ? (emergencyCategory ?? result?.assessment?.urgentReason ?? "emergency") : "";
  const [dismissedSignature, setDismissedSignature] = useState("");
  useEffect(() => { if (!emergency) setDismissedSignature(""); }, [emergency]);
  const interstitialOpen = Boolean(emergency) && dismissedSignature !== emergencySignature;
  const invalidate = () => { setResult(null); setError(""); };
  const run = () => {
    setError(""); setResult(null);
    if (triage.level === "emergency") { setResult({ blocked: true, triage, assessment: null }); return; }
    if (symptoms.trim().length < 10) { setError(t.detail); return; }
    if (!consent) { setError(t.agree); return; }
    setStage("reviewing"); mutation.mutate({ consent: true, language, symptoms, age: age === "" ? undefined : Number(age), severity: Number(severity), pregnancy, duration, history, medications, allergies });
  };
  const clear = () => { setSymptoms(""); setAge(""); setSeverity("3"); setDuration(""); setHistory(""); setMedications(""); setAllergies(""); setPregnancy(false); setConsent(false); invalidate(); };
  const copy = async () => {
    if (!result?.assessment) return; const a = result.assessment;
    try { await navigator.clipboard.writeText([t.summary, a.summary, t.questions, ...a.questionsToClarify, t.next, ...a.suggestedNextSteps, a.disclaimer].join("\n\n")); toast.success(t.copied); }
    catch { toast.error(t.copyError); }
  };
  const a = result?.assessment;
  const field = (label: string, id: string, value: string, set: (s: string) => void, max: number, type = "text", min?: number, upper?: number) => <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} min={min} max={upper} maxLength={max} value={value} onChange={e => { set(e.target.value); invalidate(); }} /></div>;
  const list = (title: string, entries: string[]) => entries.length > 0 && <section className="space-y-2"><h3 className="font-display text-lg font-semibold">{title}</h3><ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">{entries.map((entry, i) => <li key={i}>{entry}</li>)}</ul></section>;
  return <div lang={language} className="space-y-6">
    <div className="flex items-start justify-between gap-4"><div><h2 className="font-display text-2xl sm:text-3xl font-semibold">{t.title}</h2><p className="text-muted-foreground mt-2 max-w-2xl">{t.intro}</p></div><Button variant="outline" disabled={mutation.isPending} onClick={() => { setLanguage(language === "en" ? "hi" : "en"); invalidate(); }}><Languages className="h-4 w-4" />{language === "en" ? "हिन्दी" : "English"}</Button></div>
    <Card className="p-4 border-destructive/50 bg-destructive/5 flex gap-3"><AlertTriangle className="h-5 w-5 shrink-0 text-destructive" /><p className="text-sm leading-relaxed">{t.emergency}</p></Card>
    {emergency && <Card role="alert" className="p-5 space-y-2 border-destructive bg-destructive/10"><h3 className="font-semibold text-destructive">{t.urgent}</h3><p>{result?.assessment?.urgentReason || triage.message}</p><p>{triage.action || t.emergency}</p><a href="tel:112" className="font-semibold underline">{language === "hi" ? "112 पर कॉल करें" : "Call 112"}</a>{emergencyCategory === "suicidal" && <>{" · "}<a href="tel:14416" className="font-semibold underline">{language === "hi" ? "Tele-MANAS 14416 पर कॉल करें" : "Call Tele-MANAS 14416"}</a></>}</Card>}
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      <Card className="p-5 sm:p-6"><form className="space-y-5" onSubmit={e => { e.preventDefault(); run(); }}><fieldset disabled={mutation.isPending} className="space-y-5">
        <div className="space-y-2"><Label htmlFor="health-symptoms">{t.symptoms}</Label><Textarea id="health-symptoms" rows={5} maxLength={3000} required value={symptoms} onChange={e => { setSymptoms(e.target.value); invalidate(); }} placeholder={language === "en" ? "e.g. Fever, headache and cough since yesterday…" : "जैसे कल से बुखार, सिरदर्द और खांसी…"} /><p className="text-xs text-muted-foreground text-right">{symptoms.length}/3000</p></div>
        <div className="grid sm:grid-cols-2 gap-4">{field(t.age, "health-age", age, setAge, 3, "number", 0, 120)}{field(t.severity, "health-severity", severity, setSeverity, 2, "number", 1, 10)}</div>
        {field(t.duration, "health-duration", duration, setDuration, 100)}
        <div className="space-y-2"><Label htmlFor="health-history">{t.history}</Label><Textarea id="health-history" rows={2} maxLength={2000} value={history} onChange={e => { setHistory(e.target.value); invalidate(); }} /></div>
        {field(t.medications, "health-medications", medications, setMedications, 1000)}{field(t.allergies, "health-allergies", allergies, setAllergies, 1000)}
        <label className="flex gap-3 text-sm items-center"><input type="checkbox" checked={pregnancy} onChange={e => { setPregnancy(e.target.checked); invalidate(); }} />{t.pregnancy}</label>
        <label className="flex gap-3 text-sm items-start leading-relaxed"><input type="checkbox" className="mt-1 shrink-0" checked={consent} onChange={e => { setConsent(e.target.checked); invalidate(); }} />{t.consent}</label>
        <p className="text-xs text-muted-foreground">{t.privacy} <Link to="/privacy" className="underline">{language === "hi" ? "गोपनीयता" : "Privacy"}</Link></p>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-3"><Button type="submit" variant="hero" disabled={mutation.isPending || Boolean(emergency)}>{mutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />{stage === "writing" ? t.writing : t.reviewing}</> : error ? t.retry : t.submit}</Button><Button type="button" variant="outline" disabled={mutation.isPending} onClick={clear}>{t.clear}</Button></div>
      <p className="text-xs text-muted-foreground">{t.disclaimer}</p></form></Card>
      <Card className="p-5 sm:p-6 space-y-6" aria-live="polite" aria-busy={mutation.isPending}>
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-xl flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" />{t.results}</h2>{a && !emergency && <Button type="button" size="sm" variant="outline" onClick={copy}><Copy className="h-4 w-4" />{t.copy}</Button>}</div>
        {!a && <p className="text-muted-foreground py-12 text-center">{emergency ? t.urgent : mutation.isPending ? (stage === "writing" ? t.writing : t.reviewing) : t.empty}</p>}
        {!emergency && result?.triage.level === "prompt_review" && <div className="rounded-xl bg-secondary p-4 text-sm"><strong>{t.prompt}</strong><p className="mt-1">{result.triage.action}</p></div>}
        {a && !emergency && <><section><h3 className="font-semibold mb-2">{t.summary}</h3><p className="leading-relaxed whitespace-pre-wrap">{a.summary}</p></section>
          {!emergency && a.possibleCauses.length > 0 && <section className="space-y-3"><h3 className="font-display text-lg font-semibold">{t.possible}</h3>{a.possibleCauses.map((cause, i) => <div key={i} className="rounded-xl border p-4 space-y-2 text-sm"><h4 className="font-semibold">{cause.name}</h4><p>{cause.whyConsidered}</p><p className="text-muted-foreground">{cause.whatDoesNotFitOrIsUnknown}</p></div>)}</section>}
          {list(t.questions, a.questionsToClarify)}{list(t.next, a.suggestedNextSteps)}{list(t.gaps, a.evidenceGaps)}
          {!emergency && <div className="border-t pt-4 space-y-3"><p className="text-sm flex gap-2 items-center"><Stethoscope className="h-4 w-4 text-primary" />{a.suggestedSpecialty}</p><Button asChild variant="soft"><Link to="/doctors">{t.find}</Link></Button></div>}
          <p className="text-xs text-muted-foreground">{a.disclaimer}</p><p className="text-xs text-muted-foreground">{t.disclaimer}</p></>}
      </Card>
    </div>
    <AlertDialog open={interstitialOpen}>
      <AlertDialogContent onEscapeKeyDown={e => e.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">{t.urgent}</AlertDialogTitle>
          <AlertDialogDescription>{result?.assessment?.urgentReason || triage.message} {triage.action || t.emergency}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setDismissedSignature(emergencySignature)}>{language === "hi" ? "समझ गया/गई, मेरा विवरण बदलें" : "I understand, edit my text"}</AlertDialogCancel>
          {emergencyCategory === "suicidal" && <AlertDialogAction asChild><a href="tel:14416">{language === "hi" ? "Tele-MANAS 14416 पर कॉल करें" : "Call Tele-MANAS 14416"}</a></AlertDialogAction>}
          <AlertDialogAction asChild className="bg-destructive text-destructive-foreground hover:bg-destructive/90"><a href="tel:112">{language === "hi" ? "112 पर कॉल करें" : "Call 112 now"}</a></AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
