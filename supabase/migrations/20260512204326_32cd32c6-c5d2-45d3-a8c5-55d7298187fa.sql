
ALTER TABLE public.appointment_messages
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_appointment_messages_appt_created
  ON public.appointment_messages (appointment_id, created_at);

-- Allow recipient (not sender) to update delivery/read receipts.
CREATE POLICY "am_update_receipts"
ON public.appointment_messages
FOR UPDATE
TO authenticated
USING (
  sender_id <> auth.uid()
  AND public.can_chat_appointment(auth.uid(), appointment_id)
)
WITH CHECK (
  sender_id <> auth.uid()
  AND public.can_chat_appointment(auth.uid(), appointment_id)
);

-- Trigger to ensure only delivered_at / read_at can change, and only forward (not cleared).
CREATE OR REPLACE FUNCTION public.guard_appointment_message_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.body IS DISTINCT FROM OLD.body
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.appointment_id IS DISTINCT FROM OLD.appointment_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Only delivery/read receipts may be updated on appointment_messages';
  END IF;
  IF OLD.delivered_at IS NOT NULL AND NEW.delivered_at IS NULL THEN
    NEW.delivered_at := OLD.delivered_at;
  END IF;
  IF OLD.read_at IS NOT NULL AND NEW.read_at IS NULL THEN
    NEW.read_at := OLD.read_at;
  END IF;
  -- If marked read but not delivered, set delivered too.
  IF NEW.read_at IS NOT NULL AND NEW.delivered_at IS NULL THEN
    NEW.delivered_at := NEW.read_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_appt_message_update ON public.appointment_messages;
CREATE TRIGGER trg_guard_appt_message_update
BEFORE UPDATE ON public.appointment_messages
FOR EACH ROW EXECUTE FUNCTION public.guard_appointment_message_update();
