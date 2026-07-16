// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-audit-secret",
};

const SITE_URL = "https://www.instantclinic.online";
const GSC_SITE = "https://www.instantclinic.online/";

const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";

type Row = {
  url: string;
  http_status: number | null;
  jsonld_count: number;
  jsonld_valid: boolean;
  jsonld_types: string[];
  jsonld_errors: string | null;
  gsc_coverage: string | null;
  gsc_verdict: string | null;
  gsc_rich_results: any;
  last_crawl: string | null;
  notes: string | null;
};

async function fetchAndParseJsonLd(url: string): Promise<Partial<Row>> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "InstantClinicSeoAudit/1.0 (+https://www.instantclinic.online)" },
    });
    const html = await res.text();
    const matches = [...html.matchAll(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    )];
    const types: string[] = [];
    const errors: string[] = [];
    for (const m of matches) {
      try {
        const parsed = JSON.parse(m[1].trim());
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const it of items) {
          const t = it["@type"];
          if (Array.isArray(t)) types.push(...t);
          else if (typeof t === "string") types.push(t);
        }
      } catch (e) {
        errors.push(String((e as Error).message || e));
      }
    }
    return {
      http_status: res.status,
      jsonld_count: matches.length,
      jsonld_valid: matches.length > 0 && errors.length === 0,
      jsonld_types: Array.from(new Set(types)),
      jsonld_errors: errors.length ? errors.join("; ") : null,
    };
  } catch (e) {
    return {
      http_status: null,
      jsonld_count: 0,
      jsonld_valid: false,
      jsonld_types: [],
      jsonld_errors: String((e as Error).message || e),
    };
  }
}

async function inspectGsc(url: string): Promise<Partial<Row>> {
  const lovableKey = Deno.env.get("LOVABLE_API_KEY");
  const gscKey = Deno.env.get("GOOGLE_SEARCH_CONSOLE_API_KEY");
  if (!lovableKey || !gscKey) {
    return { notes: "GSC credentials missing" };
  }
  try {
    const res = await fetch(`${GATEWAY}/v1/urlInspection/index:inspect`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": gscKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inspectionUrl: url, siteUrl: GSC_SITE }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { notes: `GSC ${res.status}: ${body.slice(0, 300)}` };
    }
    const data = await res.json();
    const idx = data?.inspectionResult?.indexStatusResult ?? {};
    const rich = data?.inspectionResult?.richResultsResult ?? null;
    return {
      gsc_coverage: idx.coverageState ?? null,
      gsc_verdict: idx.verdict ?? null,
      gsc_rich_results: rich,
      last_crawl: idx.lastCrawlTime ?? null,
    };
  } catch (e) {
    return { notes: `GSC error: ${String((e as Error).message || e)}` };
  }
}

async function resolveKeyUrls(admin: any, extras: string[] = []): Promise<string[]> {
  const base = [
    `${SITE_URL}/`,
    `${SITE_URL}/about`,
    `${SITE_URL}/blog`,
    `${SITE_URL}/doctors`,
    `${SITE_URL}/privacy`,
    `${SITE_URL}/terms`,
  ];
  const { data: posts } = await admin
    .from("blog_posts")
    .select("slug")
    .eq("published", true)
    .order("published_at", { ascending: false })
    .limit(5);
  const { data: doctors } = await admin
    .from("doctors")
    .select("id")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(5);
  const postUrls = (posts ?? []).map((p: any) => `${SITE_URL}/blog/${p.slug}`);
  const docUrls = (doctors ?? []).map((d: any) => `${SITE_URL}/d/${d.id}`);
  return Array.from(new Set([...base, ...postUrls, ...docUrls, ...extras]));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auditSecret = Deno.env.get("SEO_AUDIT_SECRET") ?? Deno.env.get("SEO_CRON_TOKEN");
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // AuthZ: either a matching cron secret header OR a signed-in admin user.
    const providedSecret = req.headers.get("x-audit-secret");
    let authorized = !!auditSecret && providedSecret === auditSecret;
    if (!authorized) {
      const authHeader = req.headers.get("Authorization") ?? "";
      const jwt = authHeader.replace(/^Bearer\s+/i, "");
      if (jwt) {
        const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
          global: { headers: { Authorization: `Bearer ${jwt}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: { user } } = await userClient.auth.getUser();
        if (user) {
          const { data: role } = await admin
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "admin")
            .maybeSingle();
          authorized = !!role;
        }
      }
    }
    if (!authorized) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const extras: string[] = Array.isArray(body?.urls) ? body.urls : [];
    const urls = await resolveKeyUrls(admin, extras);

    const runId = crypto.randomUUID();
    const results: Row[] = [];

    // Sequential to be gentle on GSC quota.
    for (const url of urls) {
      const [parsed, gsc] = await Promise.all([fetchAndParseJsonLd(url), inspectGsc(url)]);
      results.push({
        url,
        http_status: parsed.http_status ?? null,
        jsonld_count: parsed.jsonld_count ?? 0,
        jsonld_valid: parsed.jsonld_valid ?? false,
        jsonld_types: parsed.jsonld_types ?? [],
        jsonld_errors: parsed.jsonld_errors ?? null,
        gsc_coverage: gsc.gsc_coverage ?? null,
        gsc_verdict: gsc.gsc_verdict ?? null,
        gsc_rich_results: gsc.gsc_rich_results ?? null,
        last_crawl: gsc.last_crawl ?? null,
        notes: gsc.notes ?? parsed["notes" as keyof typeof parsed] as any ?? null,
      });
    }

    const { error: insertError } = await admin.from("seo_checks").insert(
      results.map((r) => ({ ...r, run_id: runId })),
    );
    if (insertError) {
      console.error("insert failed", insertError);
      return new Response(JSON.stringify({ error: insertError.message, run_id: runId, results }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ run_id: runId, count: results.length, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("seo-audit error", e);
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
