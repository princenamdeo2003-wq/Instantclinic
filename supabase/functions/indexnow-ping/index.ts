import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-internal-secret",
};

const HOST = "instantclinic.online";
const SITE = `https://${HOST}`;
const KEY = "a3f7e2d8c91b4f5e8d6a2c7b9e3f1d5a";
const KEY_LOCATION = `${SITE}/${KEY}.txt`;

type Body = { urls?: string[]; all?: boolean };

async function pingIndexNow(urlList: string[]) {
  const unique = Array.from(new Set(urlList)).slice(0, 10000);
  if (!unique.length) return { ok: true, count: 0, skipped: true };

  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: unique }),
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, count: unique.length, response: text };
}

function isAuthorized(req: Request): boolean {
  const secret = Deno.env.get("INDEXNOW_INTERNAL_SECRET");
  if (!secret) return false; // refuse if no secret configured
  const provided = req.headers.get("x-internal-secret");
  return typeof provided === "string" && provided === secret;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  if (!isAuthorized(req)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: corsHeaders },
    );
  }

  try {
    const body: Body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    let urls: string[] = body.urls ?? [];

    if (body.all || (!urls.length && req.method === "GET")) {
      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        { auth: { persistSession: false, autoRefreshToken: false } },
      );
      const { data: doctors, error } = await admin
        .from("doctors")
        .select("id")
        .eq("status", "approved");
      if (error) throw error;
      urls = [
        `${SITE}/`,
        ...((doctors ?? []).map((d) => `${SITE}/d/${d.id}`)),
      ];
    }

    const result = await pingIndexNow(urls);
    return Response.json(result, { headers: corsHeaders });
  } catch (e) {
    console.error("[indexnow-ping]", e);
    return Response.json(
      { error: "Unexpected error" },
      { status: 500, headers: corsHeaders },
    );
  }
});
