// Automated RLS checks for the `prescriptions` storage bucket and table.
//
// Verifies that:
//  - A patient can read ONLY their own prescription files
//  - A doctor can read ONLY files attached to prescriptions they authored
//  - Anonymous users cannot read prescription files
//
// Run with: supabase test edge-functions (or the Lovable test tool).
//
// Uses the service role to seed isolated fixtures (random emails / UUID-tagged
// rows) and per-user anon clients (signed in via password) to assert access.

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "prescriptions";

function admin(): SupabaseClient {
  return createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function userClient(): SupabaseClient {
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Actor = {
  email: string;
  password: string;
  userId: string;
  client: SupabaseClient;
};

async function createUser(role: "patient" | "doctor", tag: string): Promise<Actor> {
  const a = admin();
  const email = `rlstest+${role}-${tag}-${crypto.randomUUID().slice(0, 8)}@example.com`;
  const password = `Pw!${crypto.randomUUID()}`;
  const { data, error } = await a.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `${role} ${tag}` },
  });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  // The handle_new_user trigger inserts into profiles; ensure role row exists.
  const { error: roleErr } = await a.from("user_roles").insert({
    user_id: data.user.id,
    role,
  });
  if (roleErr && !/duplicate/i.test(roleErr.message)) {
    throw new Error(`role insert failed: ${roleErr.message}`);
  }

  const client = userClient();
  const { error: signInErr } = await client.auth.signInWithPassword({ email, password });
  if (signInErr) throw new Error(`sign in failed: ${signInErr.message}`);

  return { email, password, userId: data.user.id, client };
}

async function createPatientRow(userId: string): Promise<string> {
  const a = admin();
  const { data, error } = await a.from("patients").insert({ user_id: userId }).select("id").single();
  if (error) throw new Error(`patient row failed: ${error.message}`);
  return data.id;
}

async function createDoctorRow(userId: string, tag: string): Promise<string> {
  const a = admin();
  const { data, error } = await a.from("doctors").insert({
    user_id: userId,
    qualifications: "MBBS",
    registration_no: `REG-${tag}-${crypto.randomUUID().slice(0, 6)}`,
    status: "approved",
  }).select("id").single();
  if (error) throw new Error(`doctor row failed: ${error.message}`);
  return data.id;
}

async function createAppointment(doctorId: string, patientId: string) {
  const a = admin();
  const { error } = await a.from("appointments").insert({
    doctor_id: doctorId,
    patient_id: patientId,
    scheduled_at: new Date(Date.now() + 86400_000).toISOString(),
    status: "confirmed",
  });
  if (error) throw new Error(`appointment failed: ${error.message}`);
}

async function uploadPrescriptionFile(doctorUserId: string): Promise<string> {
  const a = admin();
  const path = `${doctorUserId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.pdf`;
  const bytes = new TextEncoder().encode("%PDF-1.4 fake prescription");
  const { error } = await a.storage.from(BUCKET).upload(path, bytes, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw new Error(`upload failed: ${error.message}`);
  return path;
}

async function insertPrescription(opts: {
  doctorId: string;
  patientId: string;
  attachmentPath: string;
}) {
  const a = admin();
  const { error } = await a.from("prescriptions").insert({
    doctor_id: opts.doctorId,
    patient_id: opts.patientId,
    medications: [{ name: "Test", dosage: "1 tab", frequency: "OD", duration: "5 days" }],
    attachment_url: opts.attachmentPath,
  });
  if (error) throw new Error(`prescription insert failed: ${error.message}`);
}

async function canDownload(client: SupabaseClient, path: string): Promise<boolean> {
  const { data, error } = await client.storage.from(BUCKET).download(path);
  if (error || !data) return false;
  const buf = await data.arrayBuffer();
  return buf.byteLength > 0;
}

async function cleanup(userIds: string[]) {
  const a = admin();
  // Cascade-ish cleanup. Order matters: prescriptions -> appointments -> doctors/patients -> roles -> auth users.
  for (const uid of userIds) {
    const { data: docs } = await a.from("doctors").select("id").eq("user_id", uid);
    const { data: pats } = await a.from("patients").select("id").eq("user_id", uid);
    for (const d of docs ?? []) {
      await a.from("prescriptions").delete().eq("doctor_id", d.id);
      await a.from("appointments").delete().eq("doctor_id", d.id);
    }
    for (const p of pats ?? []) {
      await a.from("prescriptions").delete().eq("patient_id", p.id);
      await a.from("appointments").delete().eq("patient_id", p.id);
    }
    await a.from("doctors").delete().eq("user_id", uid);
    await a.from("patients").delete().eq("user_id", uid);
    await a.from("user_roles").delete().eq("user_id", uid);
    await a.from("profiles").delete().eq("user_id", uid);
    await a.auth.admin.deleteUser(uid).catch(() => {});
  }
}

Deno.test("prescription files: patients can only download their own; doctors only their assigned patients'", async () => {
  const tag = crypto.randomUUID().slice(0, 6);
  const patientA = await createUser("patient", `A-${tag}`);
  const patientB = await createUser("patient", `B-${tag}`);
  const doctorA = await createUser("doctor", `A-${tag}`);
  const doctorB = await createUser("doctor", `B-${tag}`);
  const allUserIds = [patientA.userId, patientB.userId, doctorA.userId, doctorB.userId];

  try {
    const patientAId = await createPatientRow(patientA.userId);
    const patientBId = await createPatientRow(patientB.userId);
    const doctorAId = await createDoctorRow(doctorA.userId, `A-${tag}`);
    const doctorBId = await createDoctorRow(doctorB.userId, `B-${tag}`);

    // Doctor A treats Patient A. Doctor B treats Patient B (unrelated to file under test).
    await createAppointment(doctorAId, patientAId);
    await createAppointment(doctorBId, patientBId);

    // Doctor A issues a prescription with attachment for Patient A.
    const filePath = await uploadPrescriptionFile(doctorA.userId);
    await insertPrescription({
      doctorId: doctorAId,
      patientId: patientAId,
      attachmentPath: filePath,
    });

    // Diagnostics
    const { data: who } = await patientA.client.auth.getUser();
    console.log("patientA signed-in uid:", who?.user?.id, "expected:", patientA.userId);
    const { data: patRows, error: patErr } = await patientA.client.from("patients").select("id, user_id");
    console.log("patientA can see patients rows:", patRows, "err:", patErr?.message);
    const { data: rxRows, error: rxErr } = await patientA.client.from("prescriptions").select("id, patient_id, attachment_url");
    console.log("patientA can see prescriptions:", rxRows, "err:", rxErr?.message);
    const { data: dlData, error: dlErr } = await patientA.client.storage.from(BUCKET).download(filePath);
    console.log("patientA download err:", dlErr?.message, "bytes:", dlData ? (await dlData.arrayBuffer()).byteLength : null);

    // 1) Patient A (owner) → ALLOWED
    assertEquals(
      await canDownload(patientA.client, filePath),
      true,
      "patient A should be able to download their own prescription file",
    );

    // 2) Patient B (unrelated) → DENIED
    assertEquals(
      await canDownload(patientB.client, filePath),
      false,
      "patient B must NOT be able to download another patient's prescription file",
    );

    // 3) Doctor A (author) → ALLOWED (file path is under their user-id folder)
    assertEquals(
      await canDownload(doctorA.client, filePath),
      true,
      "doctor A (author) should be able to download the file they uploaded",
    );

    // 4) Doctor B (unrelated) → DENIED
    assertEquals(
      await canDownload(doctorB.client, filePath),
      false,
      "doctor B must NOT be able to download a file owned by another doctor",
    );

    // 5) Anonymous → DENIED
    const anon = userClient();
    assertEquals(
      await canDownload(anon, filePath),
      false,
      "anonymous users must NOT be able to download prescription files",
    );

    // 6) Patient A cannot list/peek into doctor A's folder
    const { data: listing, error: listErr } = await patientA.client.storage
      .from(BUCKET)
      .list(doctorA.userId);
    assert(
      listErr || !listing || listing.length === 0,
      "patients must not be able to list files in a doctor's folder",
    );

    // Cleanup the storage object explicitly.
    await admin().storage.from(BUCKET).remove([filePath]);
  } finally {
    await cleanup(allUserIds);
  }
});

Deno.test("prescriptions table: patient can only read their own rows", async () => {
  const tag = crypto.randomUUID().slice(0, 6);
  const patientA = await createUser("patient", `tA-${tag}`);
  const patientB = await createUser("patient", `tB-${tag}`);
  const doctorA = await createUser("doctor", `tA-${tag}`);
  const allUserIds = [patientA.userId, patientB.userId, doctorA.userId];

  try {
    const patientAId = await createPatientRow(patientA.userId);
    const patientBId = await createPatientRow(patientB.userId);
    const doctorAId = await createDoctorRow(doctorA.userId, `tA-${tag}`);
    await createAppointment(doctorAId, patientAId);

    await insertPrescription({
      doctorId: doctorAId,
      patientId: patientAId,
      attachmentPath: `${doctorA.userId}/no-file.pdf`,
    });

    const { data: aRows } = await patientA.client
      .from("prescriptions")
      .select("id, patient_id");
    assert((aRows?.length ?? 0) >= 1, "patient A should see their own prescription row");
    assert(
      (aRows ?? []).every((r) => r.patient_id === patientAId),
      "patient A must only see their own prescription rows",
    );

    const { data: bRows } = await patientB.client
      .from("prescriptions")
      .select("id, patient_id")
      .eq("patient_id", patientAId);
    assertEquals(bRows?.length ?? 0, 0, "patient B must not see patient A's prescriptions");
  } finally {
    await cleanup(allUserIds);
  }
});
