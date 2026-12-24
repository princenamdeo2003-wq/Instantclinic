import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const SITE = "https://www.instantclinic.online";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const doctorPath = (id: string, name?: string | null) => {
  const slug = name ? slugify(name.replace(/^dr\.?\s+/i, "")) : "";
  return slug ? `/d/${id}/dr-${slug}` : `/d/${id}`;
};

Deno.serve(async () => {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const today = new Date().toISOString().slice(0, 10);

  const { data: doctors } = await admin
    .from("doctors")
    .select("id, user_id, specialty, updated_at")
    .eq("status", "approved");

  const list = doctors ?? [];
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", list.map((d: { user_id: string }) => d.user_id));
  const nameByUser = new Map<string, string | null>(
    (profiles ?? []).map((p: { user_id: string; full_name: string | null }) => [p.user_id, p.full_name]),
  );

  const entries: string[] = [
    `<url><loc>${SITE}/doctors</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/doctors/near-me</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
  ];

  const specialties = new Set<string>();
  for (const d of list) {
    const lastmod = (d.updated_at ?? today).toString().slice(0, 10);
    entries.push(
      `<url><loc>${SITE}${doctorPath(d.id, nameByUser.get(d.user_id))}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
    if (d.specialty) specialties.add(slugify(d.specialty));
  }
  for (const s of specialties) {
    entries.push(
      `<url><loc>${SITE}/doctors/specialty/${s}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    );
  }


  const { data: hospitals } = await admin
    .from("hospitals")
    .select("id, updated_at")
    .eq("status", "approved");
  for (const h of hospitals ?? []) {
    const lastmod = (h.updated_at ?? today).toString().slice(0, 10);
    entries.push(
      `<url><loc>${SITE}/h/${h.id}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=900",
      "access-control-allow-origin": "*",
    },
  });
});
