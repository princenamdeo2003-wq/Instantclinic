import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarClock, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DAY_LABELS, fmtTime, type ManualHour } from "@/lib/manualSlots";

type Props = {
  submissionId: string;
  hospitalId: string;
  doctorName: string;
  slotMinutes: number;
  onSaved?: () => void;
};

const ManualDoctorHoursDialog = ({ submissionId, hospitalId, doctorName, slotMinutes, onSaved }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hours, setHours] = useState<ManualHour[]>([]);
  const [slot, setSlot] = useState(String(slotMinutes || 15));
  const [day, setDay] = useState("1");
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("13:00");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("hospital_doctor_hours")
      .select("id, day_of_week, start_time, end_time")
      .eq("submission_id", submissionId)
      .order("day_of_week")
      .order("start_time");
    if (error) toast.error(error.message);
    setHours((data ?? []) as ManualHour[]);
    setLoading(false);
  };

  useEffect(() => { if (open) load(); /* eslint-disable-next-line */ }, [open]);

  const addHour = async () => {
    if (end <= start) return toast.error("End time must be after start time");
    const { error } = await supabase.from("hospital_doctor_hours").insert({
      submission_id: submissionId,
      hospital_id: hospitalId,
      day_of_week: Number(day),
      start_time: start,
      end_time: end,
    });
    if (error) return toast.error(error.message);
    toast.success("Hours added");
    load();
    onSaved?.();
  };

  const removeHour = async (id: string) => {
    const { error } = await supabase.from("hospital_doctor_hours").delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
    onSaved?.();
  };

  const saveSlot = async () => {
    const n = Number(slot);
    if (!n || n < 5 || n > 120) return toast.error("Slot length must be between 5 and 120 minutes");
    const { error } = await supabase
      .from("hospital_doctor_submissions")
      .update({ slot_minutes: n })
      .eq("id", submissionId);
    if (error) return toast.error(error.message);
    toast.success("Slot length saved");
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="soft">
          <CalendarClock className="w-4 h-4" /> Appointments
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Availability — {drName(doctorName)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex items-end gap-3">
            <div className="space-y-2">
              <Label htmlFor="slot-len">Slot length (minutes)</Label>
              <Input id="slot-len" type="number" min="5" max="120" value={slot} onChange={(e) => setSlot(e.target.value)} className="w-32" />
            </div>
            <Button variant="soft" onClick={saveSlot}>Save</Button>
          </div>

          <div className="space-y-2">
            <Label>Weekly hours</Label>
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center">
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAY_LABELS.map((d, i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
              <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
              <Button size="icon" variant="hero" onClick={addHour} aria-label="Add hours"><Plus className="w-4 h-4" /></Button>
            </div>
          </div>

          <div className="space-y-2">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            ) : hours.length ? (
              hours.map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-xl border border-border/60 p-3 text-sm">
                  <span>{DAY_LABELS[h.day_of_week]} · {fmtTime(h.start_time)} – {fmtTime(h.end_time)}</span>
                  <Button size="sm" variant="ghost" onClick={() => removeHour(h.id)} aria-label="Remove">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No hours yet — patients can't book until you add some.</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ManualDoctorHoursDialog;
