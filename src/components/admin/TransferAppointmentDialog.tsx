import { drName } from "@/lib/doctorName";
import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isFutureAppointmentTime } from "@/lib/appointmentTransfers";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type DoctorOption = {
  id: string;
  name: string;
  specialty: string | null;
  consultationFee: number | null;
};

export type TransferAppointmentTarget = {
  id: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  scheduledAt: string;
};

type Props = {
  appointment: TransferAppointmentTarget;
  doctors: DoctorOption[];
  onClose: () => void;
  onTransferred: () => Promise<void>;
};

const TransferAppointmentDialog = ({ appointment, doctors, onClose, onTransferred }: Props) => {
  const [newDoctorId, setNewDoctorId] = useState("");
  const [newScheduledAt, setNewScheduledAt] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const availableDoctors = doctors.filter((doctor) => doctor.id !== appointment.doctorId);
  const minimumTime = format(new Date(Date.now() + 60_000), "yyyy-MM-dd'T'HH:mm");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!newDoctorId) {
      toast.error("Choose a replacement doctor.");
      return;
    }
    if (!newScheduledAt || !isFutureAppointmentTime(newScheduledAt)) {
      toast.error("Choose a future appointment date and time.");
      return;
    }

    setSaving(true);
    const { error } = await supabase.rpc("admin_transfer_appointment", {
      _appointment_id: appointment.id,
      _new_doctor_id: newDoctorId,
      _new_scheduled_at: new Date(newScheduledAt).toISOString(),
      _note: note.trim() || undefined,
    });

    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    toast.success("Appointment transferred. The replacement doctor can now accept it.");
    await onTransferred();
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer appointment</DialogTitle>
          <DialogDescription>
            Move {appointment.patientName} from {drName(appointment.doctorName)} to another approved doctor.
            The original time was {format(new Date(appointment.scheduledAt), "MMM d, yyyy 'at' h:mm a")}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="replacement-doctor">Replacement doctor</Label>
            <Select value={newDoctorId} onValueChange={setNewDoctorId} disabled={saving}>
              <SelectTrigger id="replacement-doctor" aria-label="Replacement doctor">
                <SelectValue placeholder="Choose an approved doctor" />
              </SelectTrigger>
              <SelectContent>
                {availableDoctors.map((doctor) => (
                  <SelectItem key={doctor.id} value={doctor.id}>
                    {drName(doctor.name)}
                    {doctor.specialty ? ` · ${doctor.specialty}` : ""}
                    {doctor.consultationFee !== null ? ` · ₹${doctor.consultationFee}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableDoctors.length === 0 && (
              <p className="text-sm text-muted-foreground">No other approved doctors are available.</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-scheduled-at">New date and time</Label>
            <Input
              id="transfer-scheduled-at"
              type="datetime-local"
              min={minimumTime}
              value={newScheduledAt}
              onChange={(event) => setNewScheduledAt(event.target.value)}
              disabled={saving}
              required
            />
            <p className="text-xs text-muted-foreground">Use your device's local time. The new time must be in the future.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-note">Admin note (optional)</Label>
            <Textarea
              id="transfer-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              placeholder="Reason for the transfer"
              disabled={saving}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving || availableDoctors.length === 0}>
              {saving ? <Loader2 className="animate-spin" /> : <ArrowLeftRight />}
              {saving ? "Transferring…" : "Transfer appointment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TransferAppointmentDialog;
