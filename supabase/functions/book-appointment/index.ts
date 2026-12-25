import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type BookBody = {
  doctorId?: string;
  scheduledAt?: string;
  reason?: string;
  mode?: "availability" | "book";
  visitType?: "online" | "clinic";
  consent?: {
    telemedicine?: boolean;
    privacy?: boolean;
    guardianDeclaration?: boolean;
    marketingOptIn?: boolean;
    version?: string;
  };
};

// Must match CONSENT_VERSION in src/lib/consent.ts. Bump both together when
// the consent wording changes.
const CONSENT_VERSION = "2026-12-25-v1";

// Helper: log the full error server-side, return a generic client-safe message.
function fail(stage: string, err: unknown, clientMessage: string, status = 400) {
  console.error(`[book-appointment] ${stage}:`, err);
  return Response.json({ error: clientMessage }, { status, headers: corsHeaders });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return Response.json({ error: "Missing authorization" }, { status: 401, headers: corsHeaders });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      console.error("[book-appointment] auth:", authError);
      return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
    }

    const body = (await req.json()) as BookBody;
    const doctorId = body.doctorId?.trim();
    const scheduledAt = body.scheduledAt?.trim();
    const reason = body.reason?.trim() || null;
    const mode = body.mode === "book" ? "book" : "availability";
    const visitType = body.visitType === "clinic" ? "clinic" : "online";

    if (!doctorId || !scheduledAt) {
      return Response.json({ error: "Doctor and appointment time are required" }, { status: 400, headers: corsHeaders });
    }

    const scheduledDate = new Date(scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      return Response.json({ error: "Invalid appointment time" }, { status: 400, headers: corsHeaders });
    }

    if (scheduledDate.getTime() <= Date.now()) {
      return Response.json({ error: "Appointment time must be in the future" }, { status: 400, headers: corsHeaders });
    }

    const { data: doctor, error: doctorError } = await adminClient
      .from("doctors")
      .select("id, status, slot_minutes")
      .eq("id", doctorId)
      .eq("status", "approved")
      .maybeSingle();

    if (doctorError) {
      return fail("lookup doctor", doctorError, "Could not load doctor. Please try again.");
    }

    if (!doctor) {
      return Response.json({ available: false, error: "Doctor is not available for booking" }, { status: 404, headers: corsHeaders });
    }

    const slotIso = scheduledDate.toISOString();
    const { data: clashes, error: clashError } = await adminClient
      .from("appointments")
      .select("id, scheduled_at, status")
      .eq("doctor_id", doctorId)
      .in("status", ["pending", "confirmed"])
      .eq("scheduled_at", slotIso)
      .limit(1);

    if (clashError) {
      return fail("check availability", clashError, "Availability check failed. Please try again.");
    }

    const conflict = clashes?.[0] ?? null;
    if (conflict) {
      return Response.json({
        available: false,
        message: "That time is already taken",
        conflict: {
          scheduled_at: conflict.scheduled_at,
          status: conflict.status,
        },
      }, { status: 409, headers: corsHeaders });
    }

    if (mode === "availability") {
      return Response.json({ available: true }, { headers: corsHeaders });
    }

    // Server-side consent enforcement: booking requires explicit
    // teleconsultation + privacy/data consent and the 18+/guardian
    // declaration, at the current consent version. (Marketing opt-in is
    // optional and recorded client-side.)
    const consent = body.consent;
    if (
      !consent ||
      consent.telemedicine !== true ||
      consent.privacy !== true ||
      consent.guardianDeclaration !== true ||
      consent.version !== CONSENT_VERSION
    ) {
      return Response.json(
        { error: "Please review and tick the consent boxes to confirm your booking." },
        { status: 400, headers: corsHeaders },
      );
    }

    let { data: patient, error: patientError } = await adminClient
      .from("patients")
      .select("id")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (patientError) {
      return fail("lookup patient", patientError, "Could not load your patient profile. Please try again.");
    }

    if (!patient) {
      const { data: createdPatient, error: createPatientError } = await adminClient
        .from("patients")
        .insert({ user_id: authData.user.id })
        .select("id")
        .maybeSingle();

      if (createPatientError) {
        return fail("create patient", createPatientError, "Could not create your patient profile. Please try again.");
      }

      patient = createdPatient;
    }

    if (!patient?.id) {
      console.error("[book-appointment] prepare patient: missing patient id");
      return Response.json({ error: "Could not prepare patient profile" }, { status: 400, headers: corsHeaders });
    }

    const { data: createdAppointment, error: createAppointmentError } = await adminClient
      .from("appointments")
      .insert({
        patient_id: patient.id,
        doctor_id: doctorId,
        scheduled_at: scheduledDate.toISOString(),
        reason,
        visit_type: visitType,
      })
      .select("id")
      .maybeSingle();

    if (createAppointmentError) {
      return fail("insert appointment", createAppointmentError, "Could not create the appointment. Please try again.");
    }

    // Record consent rows linked to the appointment. Graceful degradation:
    // if the patient_consents migration is not applied on the live DB yet,
    // log a warning and still return the booking with consentRecorded:false
    // so the client keeps a local record. Never fail a booking over this.
    let consentRecorded = false;
    try {
      const { error: consentError } = await adminClient.from("patient_consents").insert([
        {
          user_id: authData.user.id,
          appointment_id: createdAppointment?.id ?? null,
          consent_type: "telemedicine",
          version: CONSENT_VERSION,
          guardian_declaration: true,
        },
        {
          user_id: authData.user.id,
          appointment_id: createdAppointment?.id ?? null,
          consent_type: "privacy_data",
          version: CONSENT_VERSION,
          guardian_declaration: true,
        },
      ]);
      if (consentError) throw consentError;
      consentRecorded = true;
    } catch (consentErr) {
      console.warn("[book-appointment] consent insert failed (migration may not be applied yet):", consentErr);
    }

    return Response.json(
      { available: true, appointmentId: createdAppointment?.id ?? null, consentRecorded },
      { headers: corsHeaders },
    );
  } catch (error) {
    console.error("[book-appointment] unexpected:", error);
    return Response.json({ error: "Unexpected error. Please try again." }, { status: 500, headers: corsHeaders });
  }
});
