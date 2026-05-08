import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const SITE = "https://instantclinic.online";

Deno.serve(async () => {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: doctors } = await admin
    .from("doctors")
    .select("id, updated_at")
    .eq("status", "approved");

  const today = new Date().toISOString().slice(0, 10);
  const urls: string[] = [
    `<url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${SITE}/auth</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
  ];

  for (const d of doctors ?? []) {
    const lastmod = (d.updated_at ?? today).slice(0, 10);
    urls.push(
      `<url><loc>${SITE}/d/${d.id}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "access-control-allow-origin": "*",
    },
  });
});
