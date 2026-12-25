import { z } from "zod";
export type HealthLanguage = "en" | "hi";
export type HealthIntake = { consent: true; language: HealthLanguage; symptoms: string; age?: number; severity?: number; pregnancy?: boolean; duration?: string; history?: string; medications?: string; allergies?: string };
export const healthResultSchema = z.object({
  blocked: z.boolean(),
  triage: z.object({ level: z.enum(["emergency", "prompt_review", "routine_screen"]), category: z.enum(["suicidal", "pregnancy", "infant_child", "stroke", "cardiac", "breathing", "allergic", "unconscious_seizure", "bleeding"]).nullable().optional(), message: z.string(), action: z.string() }),
  assessment: z.object({ summary: z.string(), possibleCauses: z.array(z.object({ name: z.string(), whyConsidered: z.string(), whatDoesNotFitOrIsUnknown: z.string() })), questionsToClarify: z.array(z.string()), suggestedNextSteps: z.array(z.string()), evidenceGaps: z.array(z.string()), suggestedSpecialty: z.string(), urgent: z.boolean(), urgentReason: z.string(), disclaimer: z.string() }).nullable(),
});
export type HealthResult = z.infer<typeof healthResultSchema>;
export async function reviewHealthIntake(intake: HealthIntake, onProgress: (stage: string) => void): Promise<HealthResult> {
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/health-assistant`, {
    method: "POST", headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY }, body: JSON.stringify(intake),
  });
  if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error || "The assistant is unavailable. Please contact a clinician."); }
  if (response.headers.get("content-type")?.includes("application/json")) return healthResultSchema.parse(await response.json());
  if (!response.body) throw new Error("The assistant returned no response.");
  const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ""; let result: HealthResult | undefined;
  const consume = (line: string) => { if (!line.trim()) return; const event = JSON.parse(line); if (event.type === "error") throw new Error(String(event.error)); if (event.type === "progress") onProgress(String(event.stage)); if (event.type === "result") result = healthResultSchema.parse(event.data); };
  try { while (true) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); let newline: number; while ((newline = buffer.indexOf("\n")) >= 0) { consume(buffer.slice(0, newline)); buffer = buffer.slice(newline + 1); } } buffer += decoder.decode(); consume(buffer); }
  finally { reader.releaseLock(); }
  if (!result) throw new Error("The assessment was interrupted. Please contact a clinician.");
  return result;
}
