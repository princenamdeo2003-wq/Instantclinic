import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Body = { doctorId?: string; date?: string; tzOffsetMinutes?: number };

// Build a Date at the given local wall-clock time on `dateStr` for a viewer whose
// timezone offset (in minutes, as returned by Date.prototype.getTimezoneOffset) is `tzOffset`.
// Example: IST = -330; so local 09:00 on 2026-04-30 is UTC 03:30.
function buildLocalDate(dateStr: string, hh: number, mm: number, tzOffset: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  // UTC ms for that wall-clock time, then add the offset to get the true UTC instant.
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0) + tzOffset * 60_000;
  return new Date(utcMs);
}

function parseTime(t: string): [number, number] {
  const [h, m] = t.split(":").map(Number);
  return [h, m ?? 0];
}

function mergeIntervals(ivs: Array<[number, number]>): Array<[number, number]> {
  if (ivs.length === 0) return [];
  const sorted = [...ivs].sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const last = out[out.length - 1];
    const cur = sorted[i];
    if (cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1]);
    else out.push(cur);
  }
  return out;
}

function subtractIntervals(base: Array<[number, number]>, blocks: Array<[number, number]>): Array<[number, number]> {
  let result = [...base];
  for (const [bs, be] of blocks) {
    const next: Array<[number, number]> = [];
    for (const [s, e] of result) {
      if (be <= s || bs >= e) { next.push([s, e]); continue; }
      if (bs > s) next.push([s, bs]);
      if (be < e) next.push([be, e]);
    }
    result = next;
  }
  return result;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = (await req.json()) as Body;
    const doctorId = body.doctorId?.trim();
    const date = body.date?.trim();
    const tzOffset = Number.isFinite(body.tzOffsetMinutes) ? Number(body.tzOffsetMinutes) : 0;
    if (!doctorId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return Response.json({ error: "doctorId and date (YYYY-MM-DD) required" }, { status: 400, headers: corsHeaders });
    }

    const { data: doctor, error: docErr } = await admin
      .from("doctors")
      .select("id, status, slot_minutes")
      .eq("id", doctorId)
      .eq("status", "approved")
      .maybeSingle();
    if (docErr) return Response.json({ error: docErr.message }, { status: 400, headers: corsHeaders });
    if (!doctor) return Response.json({ error: "Doctor not available" }, { status: 404, headers: corsHeaders });

    const slotMin: number = doctor.slot_minutes ?? 30;

    // Day-of-week interpreted in the patient's local timezone (the calendar day they picked).
    const [y, m, d] = date.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

    const [{ data: weekly }, { data: overrides }] = await Promise.all([
      admin.from("doctor_weekly_hours").select("start_time, end_time").eq("doctor_id", doctorId).eq("day_of_week", dow),
      admin.from("doctor_date_overrides").select("kind, start_time, end_time").eq("doctor_id", doctorId).eq("override_date", date),
    ]);

    let openIvs: Array<[number, number]> = [];
    for (const w of weekly ?? []) {
      const [sh, sm] = parseTime(w.start_time as string);
      const [eh, em] = parseTime(w.end_time as string);
      openIvs.push([sh * 60 + sm, eh * 60 + em]);
    }
    for (const o of overrides ?? []) {
      if (o.kind === "open" && o.start_time && o.end_time) {
        const [sh, sm] = parseTime(o.start_time as string);
        const [eh, em] = parseTime(o.end_time as string);
        openIvs.push([sh * 60 + sm, eh * 60 + em]);
      }
    }
    openIvs = mergeIntervals(openIvs);

    const closedIvs: Array<[number, number]> = [];
    for (const o of overrides ?? []) {
      if (o.kind === "closed") {
        if (o.start_time && o.end_time) {
          const [sh, sm] = parseTime(o.start_time as string);
          const [eh, em] = parseTime(o.end_time as string);
          closedIvs.push([sh * 60 + sm, eh * 60 + em]);
        } else {
          closedIvs.push([0, 24 * 60]);
        }
      }
    }
    openIvs = subtractIntervals(openIvs, closedIvs);

    // Generate candidate slots aligned to the patient's local wall clock.
    const candidates: Date[] = [];
    for (const [s, e] of openIvs) {
      for (let t = s; t + slotMin <= e; t += slotMin) {
        candidates.push(buildLocalDate(date, Math.floor(t / 60), t % 60, tzOffset));
      }
    }

    // Day window covering the patient's local day (in UTC).
    const dayStart = buildLocalDate(date, 0, 0, tzOffset).toISOString();
    const dayEnd = new Date(buildLocalDate(date, 0, 0, tzOffset).getTime() + 24 * 60 * 60_000).toISOString();
    const { data: appts, error: apptsErr } = await admin
      .from("appointments")
      .select("scheduled_at, status")
      .eq("doctor_id", doctorId)
      .in("status", ["pending", "confirmed"])
      .gte("scheduled_at", dayStart)
      .lt("scheduled_at", dayEnd);
    if (apptsErr) return Response.json({ error: apptsErr.message }, { status: 400, headers: corsHeaders });

    const bookedTimes = new Set((appts ?? []).map((a) => new Date(a.scheduled_at as string).getTime()));
    const now = Date.now();

    const slots = candidates.map((dt) => {
      const ts = dt.getTime();
      const past = ts <= now;
      return {
        time: dt.toISOString(),
        available: !bookedTimes.has(ts) && !past,
        past,
      };
    });

    return Response.json({ slotMinutes: slotMin, slots }, { headers: corsHeaders });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Unexpected" }, { status: 500, headers: corsHeaders });
  }
});
