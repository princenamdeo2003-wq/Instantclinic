import { createResponsesCall } from "../_shared/responses.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SYSTEM = `You help patients of Instant Clinic (an Indian online doctor consultation platform) prepare for a doctor visit.
You are NOT a doctor. Never diagnose, never prescribe or name medicine doses.
Given the patient's own description, return ONLY a JSON object (no markdown) with this shape:
{"summary": string, "keyPoints": string[], "questions": string[], "suggestedSpecialty": string, "urgent": boolean, "urgentReason": string}
- summary: 2-4 plain-English sentences restating the symptoms clearly for a doctor (onset, duration, severity, related factors if mentioned).
- keyPoints: up to 6 short bullet facts.
- questions: 5 to 8 useful questions the patient should ask the doctor.
- suggestedSpecialty: the most relevant doctor type (e.g. "General Physician").
- urgent: true if the description suggests an emergency (chest pain, trouble breathing, stroke signs, severe bleeding, suicidal thoughts, etc.).
- urgentReason: short reason if urgent, else "".
Reply in the same language the patient used.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return json({ error: "AI is not configured." }, 500);

  let symptoms = "";
  try {
    const body = await req.json();
    symptoms = String(body?.symptoms ?? "").trim();
  } catch { /* ignore */ }
  if (symptoms.length < 10) return json({ error: "Please describe your symptoms in a bit more detail." }, 400);
  if (symptoms.length > 3000) return json({ error: "Please keep your description under 3000 characters." }, 400);

  try {
    const { result } = createResponsesCall(
      req,
      { baseURL: "https://ai.gateway.lovable.dev/v1", apiKey, model: "openai/gpt-6-astra" },
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: symptoms },
      ],
    );
    const text = await result.text;
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return json({ error: "The assistant returned an empty answer. Please try again." }, 502);
    const p = JSON.parse(match[0]);
    const arr = (v: unknown, n: number) =>
      Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, n) : [];
    return json({
      summary: String(p.summary ?? ""),
      keyPoints: arr(p.keyPoints, 6),
      questions: arr(p.questions, 8),
      suggestedSpecialty: String(p.suggestedSpecialty ?? ""),
      urgent: Boolean(p.urgent),
      urgentReason: String(p.urgentReason ?? ""),
    });
  } catch (e) {
    // deno-lint-ignore no-explicit-any
    const status = (e as any)?.statusCode ?? (e as any)?.status;
    console.error("symptom-assistant error", status, e);
    if (status === 429) return json({ error: "Too many requests right now. Please wait a minute and try again." }, 429);
    if (status === 402) return json({ error: "AI credits have run out. Please contact Instant Clinic support." }, 402);
    if (status === 403) return json({ error: "The AI assistant is currently unavailable." }, 403);
    return json({ error: "Something went wrong while summarising. Please try again." }, 500);
  }
});
