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
  name: "list_blog_posts",
  title: "List blog posts",
  description: "List published Instant Clinic health blog posts (title, slug, excerpt, category).",
  inputSchema: {
    category: z.string().trim().min(1).optional().describe("Optional category filter."),
    limit: z.number().int().min(1).max(50).optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ category, limit }) => {
    let q = sb()
      .from("blog_posts")
      .select("slug, title, excerpt, category, author_name, reading_time, published_at")
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(limit ?? 20);
    if (category) q = q.ilike("category", category);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const posts = (data ?? []).map((p) => ({
      ...p,
      url: `https://www.instantclinic.online/blog/${p.slug}`,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(posts, null, 2) }],
      structuredContent: { count: posts.length, posts },
    };
  },
});
