import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Trash2, CalendarOff, CalendarPlus, Clock, CopyPlus, Repeat } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";

const DAYS = [
  { v: 0, label: "Sun" },
  { v: 1, label: "Mon" },
  { v: 2, label: "Tue" },
  { v: 3, label: "Wed" },
  { v: 4, label: "Thu" },
  { v: 5, label: "Fri" },
  { v: 6, label: "Sat" },
];

type Weekly = { id?: string; day_of_week: number; start_time: string; end_time: string };
type Override = {
  id?: string;
  override_date: string;
  kind: "open" | "closed";
  start_time: string | null;
  end_time: string | null;
  note: string | null;
};

export const DoctorAvailability = ({ doctorId, slotMinutes, onSlotChanged }: {
  doctorId: string;
  slotMinutes: number;
  onSlotChanged: (m: number) => void;
}) => {
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState(false);
  const [weekly, setWeekly] = useState<Weekly[]>([]);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [recurOpen, setRecurOpen] = useState(false);
  const [recur, setRecur] = useState({
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    kind: "closed" as "open" | "closed",
    start_time: "10:00",
    end_time: "13:00",
    note: "",
    days: [0, 1, 2, 3, 4, 5, 6] as number[],
  });

  const load = async () => {
    const [{ data: w }, { data: o }] = await Promise.all([
      supabase.from("doctor_weekly_hours").select("*").eq("doctor_id", doctorId).order("day_of_week"),
      supabase.from("doctor_date_overrides").select("*").eq("doctor_id", doctorId).order("override_date"),
    ]);
    setWeekly((w ?? []) as any);
    setOverrides((o ?? []) as any);
    setLoading(false);
  };

  useEffect(() => { load(); }, [doctorId]);

  const updateSlotLength = async (val: string) => {
    const m = Number(val);
    setSavingSlot(true);
    const { error } = await supabase.from("doctors").update({ slot_minutes: m }).eq("id", doctorId);
    setSavingSlot(false);
    if (error) toast.error(error.message);
    else { toast.success("Slot length updated"); onSlotChanged(m); }
  };

  const addWeekly = (day: number) => {
    setWeekly((w) => [...w, { day_of_week: day, start_time: "09:00", end_time: "17:00" }]);
  };

  const updateWeekly = (idx: number, key: keyof Weekly, val: any) => {
    setWeekly((w) => w.map((row, i) => (i === idx ? { ...row, [key]: val } : row)));
  };

  const removeWeekly = async (idx: number) => {
    const row = weekly[idx];
    if (row.id) {
      const { error } = await supabase.from("doctor_weekly_hours").delete().eq("id", row.id);
      if (error) return toast.error(error.message);
    }
    setWeekly((w) => w.filter((_, i) => i !== idx));
  };

  const duplicateDay = (sourceDay: number, target: "weekdays" | "all") => {
    const source = weekly.filter((r) => r.day_of_week === sourceDay);
    if (source.length === 0) return toast.error("Add at least one window to copy");
    const targetDays = target === "weekdays" ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
    const dest = targetDays.filter((d) => d !== sourceDay);
    setWeekly((w) => {
      const cleared = w.filter((r) => !dest.includes(r.day_of_week));
      const copies = dest.flatMap((d) =>
        source.map((r) => ({ day_of_week: d, start_time: r.start_time, end_time: r.end_time }))
      );
      return [...cleared, ...copies];
    });
    toast.success(`Copied to ${target === "weekdays" ? "Mon–Fri" : "all days"} — remember to save`);
  };


  const saveWeekly = async () => {
    for (const row of weekly) {
      if (row.end_time <= row.start_time) {
        return toast.error("End time must be after start time");
      }
    }
    const newRows = weekly.filter((r) => !r.id);
    const existing = weekly.filter((r) => r.id);
    let err: any = null;
    for (const r of existing) {
      const { error } = await supabase
        .from("doctor_weekly_hours")
        .update({ day_of_week: r.day_of_week, start_time: r.start_time, end_time: r.end_time })
        .eq("id", r.id!);
      if (error) err = error;
    }
    if (newRows.length > 0) {
      const { error } = await supabase
        .from("doctor_weekly_hours")
        .insert(newRows.map((r) => ({ doctor_id: doctorId, day_of_week: r.day_of_week, start_time: r.start_time, end_time: r.end_time })));
      if (error) err = error;
    }
    if (err) toast.error(err.message);
    else { toast.success("Weekly hours saved"); load(); }
  };

  const addOverride = (kind: "open" | "closed") => {
    setOverrides((o) => [...o, {
      override_date: new Date().toISOString().slice(0, 10),
      kind,
      start_time: kind === "open" ? "10:00" : null,
      end_time: kind === "open" ? "13:00" : null,
      note: null,
    }]);
  };

  const updateOverride = (idx: number, key: keyof Override, val: any) => {
    setOverrides((o) => o.map((row, i) => (i === idx ? { ...row, [key]: val } : row)));
  };

  const removeOverride = async (idx: number) => {
    const row = overrides[idx];
    if (row.id) {
      const { error } = await supabase.from("doctor_date_overrides").delete().eq("id", row.id);
      if (error) return toast.error(error.message);
    }
    setOverrides((o) => o.filter((_, i) => i !== idx));
  };

  const saveOverrides = async () => {
    for (const r of overrides) {
      if (r.kind === "open") {
        if (!r.start_time || !r.end_time) return toast.error("Open overrides need start and end time");
        if (r.end_time <= r.start_time) return toast.error("End time must be after start time");
      }
    }
    let err: any = null;
    for (const r of overrides.filter((x) => x.id)) {
      const { error } = await supabase
        .from("doctor_date_overrides")
        .update({
          override_date: r.override_date,
          kind: r.kind,
          start_time: r.start_time,
          end_time: r.end_time,
          note: r.note,
        })
        .eq("id", r.id!);
      if (error) err = error;
    }
    const fresh = overrides.filter((x) => !x.id);
    if (fresh.length > 0) {
      const { error } = await supabase
        .from("doctor_date_overrides")
        .insert(fresh.map((r) => ({
          doctor_id: doctorId,
          override_date: r.override_date,
          kind: r.kind,
          start_time: r.start_time,
          end_time: r.end_time,
          note: r.note,
        })));
      if (error) err = error;
    }
    if (err) toast.error(err.message);
    else { toast.success("Date overrides saved"); load(); }
  };

  const addRecurringOverride = async () => {
    const start = new Date(recur.startDate + "T00:00:00");
    const end = new Date(recur.endDate + "T00:00:00");
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return toast.error("Pick valid dates");
    if (end < start) return toast.error("End date must be after start date");
    if (recur.days.length === 0) return toast.error("Pick at least one weekday");
    if (recur.kind === "open") {
      if (!recur.start_time || !recur.end_time) return toast.error("Open overrides need start and end time");
      if (recur.end_time <= recur.start_time) return toast.error("End time must be after start time");
    }
    const rows: any[] = [];
    const cur = new Date(start);
    while (cur <= end) {
      if (recur.days.includes(cur.getDay())) {
        rows.push({
          doctor_id: doctorId,
          override_date: cur.toISOString().slice(0, 10),
          kind: recur.kind,
          start_time: recur.kind === "open" ? recur.start_time : null,
          end_time: recur.kind === "open" ? recur.end_time : null,
          note: recur.note || null,
        });
      }
      cur.setDate(cur.getDate() + 1);
    }
    if (rows.length === 0) return toast.error("No matching dates in that range");
    if (rows.length > 90) return toast.error("Range too large (max 90 dates)");
    const { error } = await supabase.from("doctor_date_overrides").insert(rows);
    if (error) return toast.error(error.message);
    toast.success(`Added ${rows.length} date overrides`);
    setRecurOpen(false);
    load();
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">Appointment slot length</h2>
        </div>
        <div className="flex items-center gap-3">
          <Select value={String(slotMinutes)} onValueChange={updateSlotLength} disabled={savingSlot}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[15, 20, 30, 45, 60].map((m) => (
                <SelectItem key={m} value={String(m)}>{m} minutes</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {savingSlot && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
        <p className="text-xs text-muted-foreground mt-2">Patients book one slot of this length at a time.</p>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h2 className="font-semibold">Weekly hours</h2>
            <p className="text-xs text-muted-foreground">Recurring availability for each day of the week.</p>
          </div>
          <Button onClick={saveWeekly} variant="hero" size="sm">Save weekly hours</Button>
        </div>
        <div className="space-y-4">
          {DAYS.map((d) => {
            const dayRows = weekly.map((row, idx) => ({ row, idx })).filter((x) => x.row.day_of_week === d.v);
            return (
              <div key={d.v} className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                  <Badge variant="outline" className="font-medium">{d.label}</Badge>
                  <div className="flex items-center gap-1 flex-wrap">
                    {dayRows.length > 0 && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => duplicateDay(d.v, "weekdays")} title="Copy to Mon–Fri">
                          <CopyPlus className="w-3.5 h-3.5" /> Mon–Fri
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => duplicateDay(d.v, "all")} title="Copy to all days">
                          <CopyPlus className="w-3.5 h-3.5" /> All days
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => addWeekly(d.v)}>
                      <Plus className="w-3.5 h-3.5" /> Add window
                    </Button>
                  </div>
                </div>
                {dayRows.length === 0 ? (
                  <div className="text-xs text-muted-foreground">Closed</div>
                ) : (
                  <div className="space-y-2">
                    {dayRows.map(({ row, idx }) => (
                      <div key={idx} className="flex items-center gap-2 flex-wrap">
                        <Input type="time" value={row.start_time?.slice(0, 5)} className="w-32"
                          onChange={(e) => updateWeekly(idx, "start_time", e.target.value)} />
                        <span className="text-muted-foreground text-sm">to</span>
                        <Input type="time" value={row.end_time?.slice(0, 5)} className="w-32"
                          onChange={(e) => updateWeekly(idx, "end_time", e.target.value)} />
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => removeWeekly(idx)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h2 className="font-semibold">Date overrides</h2>
            <p className="text-xs text-muted-foreground">Block a day off, or open extra hours on a specific date.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => addOverride("closed")} size="sm" variant="outline">
              <CalendarOff className="w-4 h-4" /> Block date
            </Button>
            <Button onClick={() => addOverride("open")} size="sm" variant="outline">
              <CalendarPlus className="w-4 h-4" /> Add hours
            </Button>
            <Button onClick={() => setRecurOpen(true)} size="sm" variant="outline">
              <Repeat className="w-4 h-4" /> Recurring
            </Button>
            <Button onClick={saveOverrides} size="sm" variant="hero">Save</Button>
          </div>
        </div>
        {overrides.length === 0 ? (
          <p className="text-sm text-muted-foreground">No date overrides yet.</p>
        ) : (
          <div className="space-y-3">
            {overrides.map((r, idx) => (
              <div key={idx} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <Badge variant={r.kind === "closed" ? "destructive" : "secondary"}>
                    {r.kind === "closed" ? "Closed" : "Extra hours"}
                  </Badge>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeOverride(idx)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Date</Label>
                    <Input type="date" value={r.override_date}
                      onChange={(e) => updateOverride(idx, "override_date", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">From {r.kind === "closed" && "(optional)"}</Label>
                    <Input type="time" value={r.start_time?.slice(0, 5) ?? ""}
                      onChange={(e) => updateOverride(idx, "start_time", e.target.value || null)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">To {r.kind === "closed" && "(optional)"}</Label>
                    <Input type="time" value={r.end_time?.slice(0, 5) ?? ""}
                      onChange={(e) => updateOverride(idx, "end_time", e.target.value || null)} />
                  </div>
                </div>
                {r.kind === "closed" && (
                  <p className="text-xs text-muted-foreground">Leave times empty to block the entire day.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={recurOpen} onOpenChange={setRecurOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add recurring date override</DialogTitle>
            <DialogDescription>
              Apply the same override to every selected weekday across a date range.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Start date</Label>
                <Input type="date" value={recur.startDate}
                  onChange={(e) => setRecur((s) => ({ ...s, startDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">End date</Label>
                <Input type="date" value={recur.endDate}
                  onChange={(e) => setRecur((s) => ({ ...s, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Type</Label>
              <Select value={recur.kind} onValueChange={(v) => setRecur((s) => ({ ...s, kind: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="closed">Closed (block)</SelectItem>
                  <SelectItem value="open">Extra hours (open)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Repeat on</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => {
                  const checked = recur.days.includes(d.v);
                  return (
                    <label key={d.v} className="flex items-center gap-1.5 border rounded-md px-2 py-1 cursor-pointer">
                      <Checkbox checked={checked} onCheckedChange={(c) => {
                        setRecur((s) => ({
                          ...s,
                          days: c ? [...s.days, d.v].sort() : s.days.filter((x) => x !== d.v),
                        }));
                      }} />
                      <span className="text-sm">{d.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            {recur.kind === "open" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">From</Label>
                  <Input type="time" value={recur.start_time}
                    onChange={(e) => setRecur((s) => ({ ...s, start_time: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">To</Label>
                  <Input type="time" value={recur.end_time}
                    onChange={(e) => setRecur((s) => ({ ...s, end_time: e.target.value }))} />
                </div>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-xs">Note (optional)</Label>
              <Input value={recur.note}
                onChange={(e) => setRecur((s) => ({ ...s, note: e.target.value }))}
                placeholder="e.g. Vacation, Conference" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRecurOpen(false)}>Cancel</Button>
            <Button variant="hero" onClick={addRecurringOverride}>Add overrides</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
