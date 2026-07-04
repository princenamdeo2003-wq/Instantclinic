import { defineTool } from "@lovable.dev/mcp-js";
import { createClient } from "@supabase/supabase-js";

function sb() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export default defineTool({
  name: "list_specialties",
  title: "List specialties",
  description: "List distinct medical specialties currently offered by approved doctors on Instant Clinic, with a count per specialty.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async () => {
    const { data, error } = await sb()
      .from("doctors")
      .select("specialty")
      .eq("status", "approved");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const counts = new Map<string, number>();
    for (const row of data ?? []) {
      const s = (row.specialty ?? "").trim();
      if (!s) continue;
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    const specialties = Array.from(counts, ([specialty, count]) => ({ specialty, count })).sort(
      (a, b) => b.count - a.count,
    );
    return {
      content: [{ type: "text", text: JSON.stringify(specialties, null, 2) }],
      structuredContent: { specialties },
    };
  },
});
