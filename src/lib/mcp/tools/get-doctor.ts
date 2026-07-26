import { defineTool } from "@lovable.dev/mcp-js";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// Public directory columns only — never internal fields such as user_id,
// status, created_at/updated_at or live queue state.
const PUBLIC_DOCTOR_COLUMNS =
  "id, specialty, qualifications, address, bio, consultation_fee, experience_years, mci_verified, photo_url, slot_minutes, clinic_map_url, clinic_visit_hours";

function sb() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export default defineTool({
  name: "get_doctor",
  title: "Get doctor profile",
  description: "Fetch a public approved doctor profile by ID from Instant Clinic.",
  inputSchema: {
    id: z.string().uuid().describe("Doctor profile UUID (the `id` in search_doctors results)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }) => {
    const { data, error } = await sb()
      .from("doctors")
      .select(PUBLIC_DOCTOR_COLUMNS)
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "Doctor not found." }], isError: true };
    const doctor = { ...data, profile_url: `https://www.instantclinic.online/d/${(data as any).id}` };
    return {
      content: [{ type: "text", text: JSON.stringify(doctor, null, 2) }],
      structuredContent: { doctor },
    };
  },
});
