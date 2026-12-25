import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Body = { limit?: number; doctorId?: string };

// Public-safe columns only: never whatsapp_phone, profile email/phone,
// payment (UPI/QR) or verification_source (internal evidence note).
const BASE_COLUMNS =
  "id, user_id, specialty, address, photo_url, consultation_fee, qualifications, bio, registration_no, slot_minutes, status, created_at, clinic_map_url, clinic_visit_hours, experience_years, mci_verified, instagram_url, facebook_url, youtube_url";
// Added by migration 20261225224500; queried with a fallback so this function
// keeps working if deployed before the migration is applied.
const VERIFICATION_COLUMNS = "registration_council, verification_status, verified_at";

/** Strip phone/email/WhatsApp contacts from bios before they go public. */
const scrubBioContacts = (bio: unknown): string | null => {
  if (!bio) return null;
  const cleaned = String(bio)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "")
    .replace(/(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|whatsapp\.com)\/\S+/gi, "")
    .replace(/(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}\b/g, "")
    .replace(/(?:\+?\d[\s()-]?){10,}\d/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();
  return cleaned || null;
};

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

    const buildQuery = (withVerification: boolean) =>
      admin
        .from("doctors")
        .select(withVerification ? `${BASE_COLUMNS}, ${VERIFICATION_COLUMNS}` : BASE_COLUMNS)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    if (doctorId) {
      let { data: doctor, error } = await buildQuery(true).eq("id", doctorId).maybeSingle();
      if (error) {
        // Verification columns may not exist yet (migration not applied).
        ({ data: doctor, error } = await buildQuery(false).eq("id", doctorId).maybeSingle());
      }
      if (error) {
        return Response.json({ error: error.message }, { status: 400, headers: corsHeaders });
      }
      if (!doctor) {
        return Response.json({ doctor: null }, { status: 404, headers: corsHeaders });
      }

      // Only public-safe fields are returned here. The doctor's WhatsApp/
      // profile phone and payment (UPI/QR) details are never exposed to
      // unauthenticated visitors.
      const { data: profile } = await admin
        .from("profiles")
        .select("full_name")
        .eq("user_id", doctor.user_id)
        .maybeSingle();

      const { user_id: _userId, status: _status, created_at: _createdAt, ...publicDoctor } = doctor;

      return Response.json({
        doctor: {
          ...publicDoctor,
          bio: scrubBioContacts((publicDoctor as { bio?: unknown }).bio),
          full_name: profile?.full_name ?? null,
        },
      }, { headers: corsHeaders });
    }

    let { data: doctors, error } = await buildQuery(true).limit(limit);
    if (error) {
      ({ data: doctors, error } = await buildQuery(false).limit(limit));
    }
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
      bio: scrubBioContacts((doctor as { bio?: unknown }).bio),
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
