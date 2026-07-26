import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Body = { limit?: number; doctorId?: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = req.method === "POST" ? ((await req.json().catch(() => ({}))) as Body) : {};
    const limit = Math.min(Math.max(Number(body.limit) || 60, 1), 100);
    const doctorId = body.doctorId?.trim();

    let query = admin
      .from("doctors")
      .select("id, user_id, specialty, address, photo_url, consultation_fee, qualifications, bio, registration_no, slot_minutes, status, created_at, clinic_map_url, clinic_visit_hours, experience_years, mci_verified, instagram_url, facebook_url, youtube_url, whatsapp_phone")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (doctorId) {
      const { data: doctor, error } = await query.eq("id", doctorId).maybeSingle();
      if (error) {
        return Response.json({ error: error.message }, { status: 400, headers: corsHeaders });
      }
      if (!doctor) {
        return Response.json({ doctor: null }, { status: 404, headers: corsHeaders });
      }

      const [{ data: profile }, { data: pay }] = await Promise.all([
        admin.from("profiles").select("full_name, phone").eq("user_id", doctor.user_id).maybeSingle(),
        admin.from("doctor_payment_methods").select("upi_id, payment_qr_url").eq("doctor_id", doctor.id).maybeSingle(),
      ]);

      return Response.json({
        doctor: {
          ...doctor,
          full_name: profile?.full_name ?? null,
          phone: profile?.phone ?? null,
          upi_id: pay?.upi_id ?? null,
          payment_qr_url: pay?.payment_qr_url ?? null,
        },
      }, { headers: corsHeaders });
    }

    const { data: doctors, error } = await query.limit(limit);
    if (error) {
      return Response.json({ error: error.message }, { status: 400, headers: corsHeaders });
    }

    const userIds = Array.from(new Set((doctors ?? []).map((doctor) => doctor.user_id).filter(Boolean)));
    let profilesByUserId = new Map<string, { full_name: string | null }>();

    if (userIds.length) {
      const { data: profiles, error: profilesError } = await admin
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      if (profilesError) {
        return Response.json({ error: profilesError.message }, { status: 400, headers: corsHeaders });
      }

      profilesByUserId = new Map(
        (profiles ?? []).map((profile) => [profile.user_id, { full_name: profile.full_name ?? null }])
      );
    }

    const safeDoctors = (doctors ?? []).map(({ user_id, status, created_at, ...doctor }) => ({
      ...doctor,
      full_name: profilesByUserId.get(user_id)?.full_name ?? null,
    }));

    return Response.json({ doctors: safeDoctors }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unexpected error" },
      { status: 500, headers: corsHeaders },
    );
  }
});
