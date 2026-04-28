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
};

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
      return Response.json({ error: authError?.message ?? "Unauthorized" }, { status: 401, headers: corsHeaders });
    }

    const body = (await req.json()) as BookBody;
    const doctorId = body.doctorId?.trim();
    const scheduledAt = body.scheduledAt?.trim();
    const reason = body.reason?.trim() || null;
    const mode = body.mode === "book" ? "book" : "availability";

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
      .select("id, status")
      .eq("id", doctorId)
      .eq("status", "approved")
      .maybeSingle();

    if (doctorError) {
      return Response.json({ error: doctorError.message, details: doctorError.details, hint: doctorError.hint, stage: "lookup doctor" }, { status: 400, headers: corsHeaders });
    }

    if (!doctor) {
      return Response.json({ available: false, error: "Doctor is not available for booking" }, { status: 404, headers: corsHeaders });
    }

    const slotMinutes = 30;
    const windowStart = new Date(scheduledDate.getTime() - slotMinutes * 60_000).toISOString();
    const windowEnd = new Date(scheduledDate.getTime() + slotMinutes * 60_000).toISOString();

    const { data: clashes, error: clashError } = await adminClient
      .from("appointments")
      .select("id, scheduled_at, status")
      .eq("doctor_id", doctorId)
      .in("status", ["pending", "confirmed"])
      .gte("scheduled_at", windowStart)
      .lte("scheduled_at", windowEnd)
      .order("scheduled_at", { ascending: true })
      .limit(1);

    if (clashError) {
      return Response.json({ error: clashError.message, details: clashError.details, hint: clashError.hint, stage: "check availability" }, { status: 400, headers: corsHeaders });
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

    let { data: patient, error: patientError } = await adminClient
      .from("patients")
      .select("id")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (patientError) {
      return Response.json({ error: patientError.message, details: patientError.details, hint: patientError.hint, stage: "lookup patient" }, { status: 400, headers: corsHeaders });
    }

    if (!patient) {
      const { data: createdPatient, error: createPatientError } = await adminClient
        .from("patients")
        .insert({ user_id: authData.user.id })
        .select("id")
        .maybeSingle();

      if (createPatientError) {
        return Response.json({ error: createPatientError.message, details: createPatientError.details, hint: createPatientError.hint, stage: "create patient" }, { status: 400, headers: corsHeaders });
      }

      patient = createdPatient;
    }

    if (!patient?.id) {
      return Response.json({ error: "Could not prepare patient profile", stage: "prepare patient" }, { status: 400, headers: corsHeaders });
    }

    const { data: createdAppointment, error: createAppointmentError } = await adminClient
      .from("appointments")
      .insert({
        patient_id: patient.id,
        doctor_id: doctorId,
        scheduled_at: scheduledDate.toISOString(),
        reason,
      })
      .select("id")
      .maybeSingle();

    if (createAppointmentError) {
      return Response.json({
        error: createAppointmentError.message,
        details: createAppointmentError.details,
        hint: createAppointmentError.hint,
        code: createAppointmentError.code,
        stage: "insert appointment",
      }, { status: 400, headers: corsHeaders });
    }

    return Response.json({ available: true, appointmentId: createdAppointment?.id ?? null }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({
      error: error instanceof Error ? error.message : "Unexpected error",
      stage: "unexpected",
    }, { status: 500, headers: corsHeaders });
  }
});
