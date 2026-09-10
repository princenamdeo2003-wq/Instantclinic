import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-internal-secret",
};

const HOST = "www.instantclinic.online";
const SITE = `https://${HOST}`;
const KEY = "a3f7e2d8c91b4f5e8d6a2c7b9e3f1d5a";
const KEY_LOCATION = `${SITE}/${KEY}.txt`;

type Body = { urls?: string[]; doctorIds?: string[]; all?: boolean };

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const doctorPath = (id: string, name?: string | null) => {
  const slug = name ? slugify(name.replace(/^dr\.?\s+/i, "")) : "";
  return slug ? `/d/${id}/dr-${slug}` : `/d/${id}`;
};

function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/** Canonical, slug-based URLs for the given approved doctors (or all of them). */
async function doctorUrls(ids?: string[]) {
  const db = admin();
  let q = db.from("doctors").select("id, user_id, specialty").eq("status", "approved");
  if (ids?.length) q = q.in("id", ids);
  const { data: doctors, error } = await q;
  if (error) throw error;
  const list = doctors ?? [];
  if (!list.length) return [];

  const { data: profiles } = await db
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", list.map((d: { user_id: string }) => d.user_id));
  const nameByUser = new Map<string, string | null>(
    (profiles ?? []).map((p: { user_id: string; full_name: string | null }) => [p.user_id, p.full_name]),
  );

  const urls = new Set<string>([`${SITE}/`, `${SITE}/doctors`, `${SITE}/sitemap.xml`, `${SITE}/doctors-sitemap.xml`]);
  for (const d of list) {
    urls.add(`${SITE}${doctorPath(d.id, nameByUser.get(d.user_id))}`);
    if (d.specialty) urls.add(`${SITE}/doctors/specialty/${slugify(d.specialty)}`);
  }
  return Array.from(urls);
}

async function pingIndexNow(urlList: string[]) {
  const unique = Array.from(new Set(urlList)).slice(0, 10000);
  if (!unique.length) return { ok: true, count: 0, skipped: true };

  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: unique }),
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, count: unique.length, urls: unique, response: text };
}

/** Internal secret (cron/server) or a signed-in admin user. */
async function isAuthorized(req: Request): Promise<boolean> {
  const secret = Deno.env.get("INDEXNOW_INTERNAL_SECRET");
  const provided = req.headers.get("x-internal-secret");
  if (secret && provided === secret) return true;

  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return false;
  const db = admin();
  const { data: userRes } = await db.auth.getUser(token);
  const uid = userRes?.user?.id;
  if (!uid) return false;
  const { data: role } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", uid)
    .eq("role", "admin")
    .maybeSingle();
  return !!role;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  if (!(await isAuthorized(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
  }

  try {
    const body: Body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    let urls: string[] = body.urls ?? [];

    if (body.doctorIds?.length) {
      urls = [...urls, ...(await doctorUrls(body.doctorIds))];
    } else if (body.all || (!urls.length && req.method === "GET")) {
      urls = [...urls, ...(await doctorUrls())];
    }

    const result = await pingIndexNow(urls);
    return Response.json(result, { headers: corsHeaders });
  } catch (e) {
    console.error("[indexnow-ping]", e);
    return Response.json({ error: "Unexpected error" }, { status: 500, headers: corsHeaders });
  }
});
