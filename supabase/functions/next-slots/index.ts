import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Body = { doctorIds?: string[]; tzOffsetMinutes?: number; lookaheadDays?: number; perDoctor?: number };

function buildLocalDate(y: number, mo: number, d: number, hh: number, mm: number, tzOffset: number) {
  return new Date(Date.UTC(y, mo - 1, d, hh, mm, 0, 0) + tzOffset * 60_000);
}
function parseTime(t: string): [number, number] {
  const [h, m] = t.split(":").map(Number);
  return [h, m ?? 0];
}
function mergeIntervals(ivs: Array<[number, number]>): Array<[number, number]> {
  if (!ivs.length) return [];
  const s = [...ivs].sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [s[0]];
  for (let i = 1; i < s.length; i++) {
    const last = out[out.length - 1], cur = s[i];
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

function ymdLocal(date: Date, tzOffset: number) {
  // Convert UTC instant to viewer's wall clock by subtracting offset
  const local = new Date(date.getTime() - tzOffset * 60_000);
  return {
    y: local.getUTCFullYear(),
    m: local.getUTCMonth() + 1,
    d: local.getUTCDate(),
    dow: local.getUTCDay(),
    str: `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}-${String(local.getUTCDate()).padStart(2, "0")}`,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = (await req.json().catch(() => ({}))) as Body;
    const ids = (body.doctorIds ?? []).filter((x): x is string => typeof x === "string").slice(0, 100);
    const tz = Number.isFinite(body.tzOffsetMinutes) ? Number(body.tzOffsetMinutes) : 0;
    const lookahead = Math.min(Math.max(body.lookaheadDays ?? 14, 1), 30);
    const perDoc = Math.min(Math.max(body.perDoctor ?? 3, 1), 6);
    if (ids.length === 0) return Response.json({ slots: {} }, { headers: corsHeaders });

    const [{ data: docs }, { data: weekly }, { data: overrides }, { data: appts }] = await Promise.all([
      admin.from("doctors").select("id, slot_minutes, status").in("id", ids).eq("status", "approved"),
      admin.from("doctor_weekly_hours").select("doctor_id, day_of_week, start_time, end_time").in("doctor_id", ids),
      admin.from("doctor_date_overrides").select("doctor_id, override_date, kind, start_time, end_time").in("doctor_id", ids),
      admin.from("appointments").select("doctor_id, scheduled_at, status").in("doctor_id", ids).in("status", ["pending", "confirmed"]).gte("scheduled_at", new Date().toISOString()),
    ]);

    const weeklyByDoc = new Map<string, any[]>();
    (weekly ?? []).forEach((w) => {
      const arr = weeklyByDoc.get(w.doctor_id) ?? [];
      arr.push(w); weeklyByDoc.set(w.doctor_id, arr);
    });
    const ovByDoc = new Map<string, any[]>();
    (overrides ?? []).forEach((o) => {
      const arr = ovByDoc.get(o.doctor_id) ?? [];
      arr.push(o); ovByDoc.set(o.doctor_id, arr);
    });
    const bookedByDoc = new Map<string, Set<number>>();
    (appts ?? []).forEach((a) => {
      const set = bookedByDoc.get(a.doctor_id) ?? new Set<number>();
      set.add(new Date(a.scheduled_at as string).getTime());
      bookedByDoc.set(a.doctor_id, set);
    });

    const now = Date.now();
    const result: Record<string, { time: string; slotMinutes: number }[]> = {};

    for (const doc of docs ?? []) {
      const slotMin: number = doc.slot_minutes ?? 30;
      const found: { time: string; slotMinutes: number }[] = [];
      const booked = bookedByDoc.get(doc.id) ?? new Set<number>();
      const wkly = weeklyByDoc.get(doc.id) ?? [];
      const ovs = ovByDoc.get(doc.id) ?? [];

      for (let dayOffset = 0; dayOffset < lookahead && found.length < perDoc; dayOffset++) {
        const probe = new Date(now + dayOffset * 24 * 60 * 60_000);
        const { y, m, d, dow, str } = ymdLocal(probe, tz);

        let openIvs: Array<[number, number]> = [];
        for (const w of wkly) {
          if (w.day_of_week !== dow) continue;
          const [sh, sm] = parseTime(w.start_time as string);
          const [eh, em] = parseTime(w.end_time as string);
          openIvs.push([sh * 60 + sm, eh * 60 + em]);
        }
        const dayOvs = ovs.filter((o) => o.override_date === str);
        for (const o of dayOvs) {
          if (o.kind === "open" && o.start_time && o.end_time) {
            const [sh, sm] = parseTime(o.start_time);
            const [eh, em] = parseTime(o.end_time);
            openIvs.push([sh * 60 + sm, eh * 60 + em]);
          }
        }
        openIvs = mergeIntervals(openIvs);
        const closedIvs: Array<[number, number]> = [];
        for (const o of dayOvs) {
          if (o.kind === "closed") {
            if (o.start_time && o.end_time) {
              const [sh, sm] = parseTime(o.start_time);
              const [eh, em] = parseTime(o.end_time);
              closedIvs.push([sh * 60 + sm, eh * 60 + em]);
            } else closedIvs.push([0, 24 * 60]);
          }
        }
        openIvs = subtractIntervals(openIvs, closedIvs);

        for (const [s, e] of openIvs) {
          for (let t = s; t + slotMin <= e; t += slotMin) {
            const dt = buildLocalDate(y, m, d, Math.floor(t / 60), t % 60, tz);
            const ts = dt.getTime();
            if (ts <= now) continue;
            if (booked.has(ts)) continue;
            found.push({ time: dt.toISOString(), slotMinutes: slotMin });
            if (found.length >= perDoc) break;
          }
          if (found.length >= perDoc) break;
        }
      }

      result[doc.id] = found;
    }

    return Response.json({ slots: result }, { headers: corsHeaders });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Unexpected" }, { status: 500, headers: corsHeaders });
  }
});
