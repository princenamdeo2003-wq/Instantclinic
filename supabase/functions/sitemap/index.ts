import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const SITE = "https://www.instantclinic.online";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Keep this allow-list aligned with src/lib/practiceCities.ts. Parsing the
// second-to-last comma-separated address token mistakes state names for cities
// in common Indian addresses (e.g. "Bhopal, Madhya Pradesh, India").
const PRACTICE_CITIES = [
  "Bandanwara", "Bhopal", "Ghatol", "Jeypore", "Khandwa", "Pune", "Satna",
];
const extractCity = (address?: string | null) => {
  if (!address) return null;
  return PRACTICE_CITIES.find((city) => new RegExp(`\\b${city}\\b`, "i").test(address)) ?? null;
};

Deno.serve(async () => {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: doctors } = await admin
    .from("doctors")
    .select("id, user_id, updated_at, specialty, address")
    .eq("status", "approved");

  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", (doctors ?? []).map((d: { user_id: string }) => d.user_id));
  const nameByUser = new Map<string, string | null>(
    (profiles ?? []).map((p: { user_id: string; full_name: string | null }) => [p.user_id, p.full_name]),
  );
  const doctorPath = (id: string, name?: string | null) => {
    const slug = name ? slugify(name.replace(/^dr\.?\s+/i, "")) : "";
    return slug ? `/d/${id}/dr-${slug}` : `/d/${id}`;
  };

  const today = new Date().toISOString().slice(0, 10);
  const PAGE_SIZE = 12;
  const urls: string[] = [
    `<url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${SITE}/about</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
    `<url><loc>${SITE}/terms</loc><lastmod>2026-06-30</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
    `<url><loc>${SITE}/privacy</loc><lastmod>2026-06-30</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
    `<url><loc>${SITE}/doctors</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/doctors/near-me</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/telemedicine</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/online-consultation</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/doctor-directory</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${SITE}/alternatives</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
    ...["practo", "apollo-247", "tata-1mg", "justdial-doctors"].map(
      (s) => `<url><loc>${SITE}/alternatives/${s}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
    ),
    `<url><loc>${SITE}/blog</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
  ];

  const { data: posts } = await admin
    .from("blog_posts")
    .select("slug, updated_at")
    .eq("published", true);
  for (const post of posts ?? []) {
    const lastmod = (post.updated_at ?? today).slice(0, 10);
    urls.push(
      `<url><loc>${SITE}/blog/${post.slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
  }

  const totalDoctors = (doctors ?? []).length;
  const totalPages = Math.max(1, Math.ceil(totalDoctors / PAGE_SIZE));
  for (let p = 2; p <= totalPages; p++) {
    urls.push(
      `<url><loc>${SITE}/doctors/page/${p}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.6</priority></url>`,
    );
  }


  const specialtyCounts = new Map<string, number>();
  const cityCounts = new Map<string, number>();

  for (const d of doctors ?? []) {
    const lastmod = (d.updated_at ?? today).slice(0, 10);
    urls.push(
      `<url><loc>${SITE}${doctorPath(d.id, nameByUser.get(d.user_id))}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
    if (d.specialty) {
      const s = slugify(d.specialty);
      specialtyCounts.set(s, (specialtyCounts.get(s) ?? 0) + 1);
    }
    const c = extractCity(d.address);
    if (c) {
      const cs = slugify(c);
      cityCounts.set(cs, (cityCounts.get(cs) ?? 0) + 1);
    }
  }

  for (const [s, count] of specialtyCounts) {
    urls.push(
      `<url><loc>${SITE}/doctors/specialty/${s}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    );
    // /page/1 redirects to the base URL — listing it creates duplicates.
    const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
    for (let p = 2; p <= pages; p++) {
      urls.push(
        `<url><loc>${SITE}/doctors/specialty/${s}/page/${p}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.5</priority></url>`,
      );
    }
  }
  for (const [c, count] of cityCounts) {
    urls.push(
      `<url><loc>${SITE}/doctors/in/${c}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    );
    const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
    for (let p = 2; p <= pages; p++) {
      urls.push(
        `<url><loc>${SITE}/doctors/in/${c}/page/${p}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.5</priority></url>`,
      );
    }
  }




  const { data: hospitals } = await admin
    .from("hospitals")
    .select("id, updated_at")
    .eq("status", "approved");
  for (const h of hospitals ?? []) {
    const lastmod = (h.updated_at ?? today).toString().slice(0, 10);
    urls.push(
      `<url><loc>${SITE}/h/${h.id}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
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
