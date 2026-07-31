export type ManualHour = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};

export const fmtTime = (t: string) => {
  const m = toMinutes(t);
  const d = new Date();
  d.setHours(Math.floor(m / 60), m % 60, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

/** Build bookable slot start times for a given date from weekly hours. */
export const buildSlots = (
  date: Date,
  hours: ManualHour[],
  slotMinutes: number,
  takenIso: string[]
): { iso: string; label: string; taken: boolean }[] => {
  const step = Math.max(5, slotMinutes || 15);
  const taken = new Set(takenIso.map((t) => new Date(t).getTime()));
  const now = Date.now();
  const slots: { iso: string; label: string; taken: boolean }[] = [];

  hours
    .filter((h) => h.day_of_week === date.getDay())
    .sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time))
    .forEach((h) => {
      const start = toMinutes(h.start_time);
      const end = toMinutes(h.end_time);
      for (let m = start; m + step <= end; m += step) {
        const d = new Date(date);
        d.setHours(Math.floor(m / 60), m % 60, 0, 0);
        if (d.getTime() <= now) continue;
        slots.push({
          iso: d.toISOString(),
          label: d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
          taken: taken.has(d.getTime()),
        });
      }
    });

  return slots;
};

export const nextDays = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    return d;
  });
