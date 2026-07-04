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
  name: "search_doctors",
  title: "Search doctors",
  description:
    "Search approved doctors on Instant Clinic. Filter by specialty (partial match) and/or city (matched against the doctor's address). Returns basic profile info with a shareable link.",
  inputSchema: {
    specialty: z.string().trim().min(1).optional().describe("Specialty keyword, e.g. 'cardiologist'."),
    city: z.string().trim().min(1).optional().describe("City name to match against the doctor's address."),
    limit: z.number().int().min(1).max(50).optional().describe("Max results (default 10)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ specialty, city, limit }) => {
    const max = limit ?? 10;
    let q = sb()
      .from("doctors")
      .select("id, specialty, qualifications, address, bio, consultation_fee, experience_years, mci_verified, photo_url")
      .eq("status", "approved")
      .limit(max);
    if (specialty) q = q.ilike("specialty", `%${specialty}%`);
    if (city) q = q.ilike("address", `%${city}%`);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const results = (data ?? []).map((d) => ({
      ...d,
      profile_url: `https://www.instantclinic.online/d/${d.id}`,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      structuredContent: { count: results.length, doctors: results },
    };
  },
});
