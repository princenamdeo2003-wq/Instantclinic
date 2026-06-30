import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Cache-Control": "public, max-age=300",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data, error } = await admin.rpc("public_stats");
    if (error) throw error;

    const row = (data?.[0] ?? {}) as {
      patients_count?: number | string;
      doctors_count?: number | string;
      appointments_count?: number | string;
    };

    return Response.json(
      {
        patients_count: Number(row.patients_count) || 0,
        doctors_count: Number(row.doctors_count) || 0,
        appointments_count: Number(row.appointments_count) || 0,
      },
      { headers: corsHeaders },
    );
  } catch (e) {
    console.error("[public-stats]", e);
    return Response.json(
      { patients_count: 0, doctors_count: 0, appointments_count: 0 },
      { status: 200, headers: corsHeaders },
    );
  }
});
