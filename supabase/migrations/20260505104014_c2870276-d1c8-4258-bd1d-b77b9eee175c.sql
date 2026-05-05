
CREATE TABLE public.appointment_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  body TEXT NOT NULL CHECK (length(trim(body)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_appointment_messages_appt ON public.appointment_messages(appointment_id, created_at);

ALTER TABLE public.appointment_messages ENABLE ROW LEVEL SECURITY;

-- Helper: is the current user a participant of the appointment, and is it confirmed/completed?
CREATE OR REPLACE FUNCTION public.can_chat_appointment(_user uuid, _appointment uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.appointments a
    LEFT JOIN public.doctors d ON d.id = a.doctor_id
    LEFT JOIN public.patients p ON p.id = a.patient_id
    WHERE a.id = _appointment
      AND a.status IN ('confirmed','completed')
      AND (d.user_id = _user OR p.user_id = _user)
  );
$$;

CREATE POLICY am_select ON public.appointment_messages
FOR SELECT TO authenticated
USING (public.can_chat_appointment(auth.uid(), appointment_id));

CREATE POLICY am_insert ON public.appointment_messages
FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND public.can_chat_appointment(auth.uid(), appointment_id)
);

ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_messages;
ALTER TABLE public.appointment_messages REPLICA IDENTITY FULL;

-- Notify the other participant when a message is sent
CREATE OR REPLACE FUNCTION public.notify_appointment_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  doctor_user UUID;
  patient_user UUID;
  recipient UUID;
  sender_name TEXT;
  link TEXT;
BEGIN
  SELECT d.user_id, p.user_id INTO doctor_user, patient_user
  FROM public.appointments a
  JOIN public.doctors d ON d.id = a.doctor_id
  JOIN public.patients p ON p.id = a.patient_id
  WHERE a.id = NEW.appointment_id;

  IF NEW.sender_id = doctor_user THEN
    recipient := patient_user;
    link := '/patient';
  ELSE
    recipient := doctor_user;
    link := '/doctor';
  END IF;

  SELECT full_name INTO sender_name FROM public.profiles WHERE user_id = NEW.sender_id;

  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (recipient, 'New message', COALESCE(sender_name, 'Someone') || ': ' || left(NEW.body, 120), link);

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_appointment_message
AFTER INSERT ON public.appointment_messages
FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_message();
