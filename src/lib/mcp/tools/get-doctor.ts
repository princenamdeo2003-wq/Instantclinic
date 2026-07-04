import { defineTool } from "@lovable.dev/mcp-js";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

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
  description: "Fetch a full approved doctor profile by ID from Instant Clinic.",
  inputSchema: {
    id: z.string().uuid().describe("Doctor profile UUID (the `id` in search_doctors results)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }) => {
    const { data, error } = await sb()
      .from("doctors")
      .select("*")
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "Doctor not found." }], isError: true };
    const doctor = { ...data, profile_url: `https://www.instantclinic.online/d/${data.id}` };
    return {
      content: [{ type: "text", text: JSON.stringify(doctor, null, 2) }],
      structuredContent: { doctor },
    };
  },
});
