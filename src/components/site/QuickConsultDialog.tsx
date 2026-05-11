import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowRight, Loader2 } from "lucide-react";
import { analytics } from "@/lib/analytics";

const schema = z.object({
  symptoms: z.string().trim().min(4, "Briefly describe your symptoms").max(500, "Keep it under 500 characters"),
  preferredWindow: z.enum(["asap", "morning", "afternoon", "evening", "specific"]),
  preferredAt: z.string().trim().max(40).optional(),
});

export type QuickConsultDraft = z.infer<typeof schema>;

interface Props {
  trigger: React.ReactNode;
}

const QuickConsultDialog = ({ trigger }: Props) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [symptoms, setSymptoms] = useState("");
  const [preferredWindow, setPreferredWindow] = useState<QuickConsultDraft["preferredWindow"]>("asap");
  const [preferredAt, setPreferredAt] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = schema.safeParse({ symptoms, preferredWindow, preferredAt });
    if (!parsed.success) {
      return toast.error(parsed.error.issues[0].message);
    }
    if (parsed.data.preferredWindow === "specific" && !parsed.data.preferredAt) {
      return toast.error("Pick a date & time or change preferred window");
    }
    setBusy(true);
    try {
      sessionStorage.setItem("ic_quick_consult", JSON.stringify(parsed.data));
      analytics.consultDraftSubmitted({
        preferred_window: parsed.data.preferredWindow,
        symptom_length: parsed.data.symptoms.length,
      });
      toast.success("Saved — sign up to confirm your appointment");
      setOpen(false);
      navigate("/auth?role=patient&intent=consult");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) analytics.consultStarted(); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Quick consult</DialogTitle>
          <DialogDescription>
            Tell us a bit about your visit — we'll save it while you sign up.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="qc-symptoms">What's going on?</Label>
            <Textarea
              id="qc-symptoms"
              placeholder="e.g. fever and sore throat for 2 days"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              maxLength={500}
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="qc-window">Preferred time</Label>
            <Select
              value={preferredWindow}
              onValueChange={(v) => setPreferredWindow(v as QuickConsultDraft["preferredWindow"])}
            >
              <SelectTrigger id="qc-window">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asap">As soon as possible</SelectItem>
                <SelectItem value="morning">Morning (8am–12pm)</SelectItem>
                <SelectItem value="afternoon">Afternoon (12pm–5pm)</SelectItem>
                <SelectItem value="evening">Evening (5pm–10pm)</SelectItem>
                <SelectItem value="specific">Pick a specific time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {preferredWindow === "specific" && (
            <div className="space-y-2">
              <Label htmlFor="qc-when">Date & time</Label>
              <Input
                id="qc-when"
                type="datetime-local"
                value={preferredAt}
                onChange={(e) => setPreferredAt(e.target.value)}
              />
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="soft" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" disabled={busy}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Continue <ArrowRight className="w-4 h-4" /></>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default QuickConsultDialog;
