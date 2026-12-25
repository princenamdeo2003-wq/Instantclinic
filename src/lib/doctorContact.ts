import { supabase } from "@/integrations/supabase/client";

// Doctor WhatsApp reads go through SECURITY DEFINER RPCs (migration
// 20261225224500) because whatsapp_phone is not directly selectable once the
// column-grant migration is applied. Each helper falls back to the old direct
// select only when the RPC errors (i.e. pre-migration), mirroring DoctorPublic.

export type DoctorContact = { whatsapp_phone: string | null; profile_phone: string | null };

const rowOf = (data: unknown) => (Array.isArray(data) ? data[0] : data) as any;

/** Own WhatsApp number for the doctor dashboard form. */
export async function fetchMyDoctorWhatsapp(userId: string): Promise<string | null> {
  const { data, error } = await (supabase as any).rpc("get_my_doctor_contact");
  if (!error) return rowOf(data)?.whatsapp_phone ?? null;
  const { data: d } = await supabase
    .from("doctors")
    .select("whatsapp_phone")
    .eq("user_id", userId)
    .maybeSingle();
  return (d as any)?.whatsapp_phone ?? null;
}

/**
 * Doctor WhatsApp + profile phone. The RPC returns a row only for the doctor
 * themself, an admin, or a patient with a confirmed/completed appointment.
 */
export async function fetchDoctorContact(doctorId: string): Promise<DoctorContact | null> {
  const { data, error } = await (supabase as any).rpc("get_confirmed_doctor_contact", {
    _doctor_id: doctorId,
  });
  if (!error) {
    const row = rowOf(data);
    return row
      ? { whatsapp_phone: row.whatsapp_phone ?? null, profile_phone: row.profile_phone ?? null }
      : null;
  }
  const { data: d } = await supabase
    .from("doctors")
    .select("user_id, whatsapp_phone")
    .eq("id", doctorId)
    .maybeSingle();
  if (!d) return null;
  let phone: string | null = null;
  if ((d as any).user_id) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("phone")
      .eq("user_id", (d as any).user_id)
      .maybeSingle();
    phone = (prof as any)?.phone ?? null;
  }
  return { whatsapp_phone: (d as any).whatsapp_phone ?? null, profile_phone: phone };
}

/** Batch variant keyed by doctor id; doctors without access are absent. */
export async function fetchDoctorContacts(
  doctorIds: string[],
): Promise<Map<string, DoctorContact>> {
  const entries = await Promise.all(
    doctorIds.map(async (id) => [id, await fetchDoctorContact(id)] as const),
  );
  return new Map(entries.filter((e): e is [string, DoctorContact] => !!e[1]));
}
