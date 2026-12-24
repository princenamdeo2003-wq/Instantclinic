-- Notify the other participant when someone joins the in-site video room.
-- Client-side INSERT on notifications is blocked by RLS, so this SECURITY
-- DEFINER RPC validates the caller is the patient/doctor of a CONFIRMED
-- online appointment, dedupes within 10 minutes, and inserts the row.
CREATE OR REPLACE FUNCTION public.notify_consult_join(p_appointment_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  appt public.appointments%ROWTYPE;
  patient_user UUID; doctor_user UUID; caller UUID := auth.uid();
  target_user UUID; caller_name TEXT; title_text TEXT;
BEGIN
  IF caller IS NULL THEN RETURN; END IF;
  SELECT * INTO appt FROM public.appointments WHERE id = p_appointment_id;
  IF NOT FOUND OR appt.status <> 'confirmed' OR appt.visit_type = 'clinic' THEN RETURN; END IF;
  SELECT user_id INTO patient_user FROM public.patients WHERE id = appt.patient_id;
  SELECT user_id INTO doctor_user FROM public.doctors WHERE id = appt.doctor_id;
  IF caller = doctor_user THEN
    target_user := patient_user;
    SELECT 'Dr. ' || COALESCE(full_name, 'Your doctor') INTO caller_name FROM public.profiles WHERE user_id = caller;
    title_text := COALESCE(caller_name, 'Your doctor') || ' is waiting on video call';
  ELSIF caller = patient_user THEN
    target_user := doctor_user;
    SELECT COALESCE(full_name, 'Your patient') INTO caller_name FROM public.profiles WHERE user_id = caller;
    title_text := caller_name || ' joined the video call';
  ELSE
    RETURN;
  END IF;
  IF target_user IS NULL THEN RETURN; END IF;
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = target_user AND link = '/consult/' || p_appointment_id::text
      AND created_at > now() - interval '10 minutes'
  ) THEN RETURN; END IF;
  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (target_user, title_text,
    'Tap Join Video Call to enter your secure InstantClinic consultation.',
    '/consult/' || p_appointment_id::text);
END; $$;
GRANT EXECUTE ON FUNCTION public.notify_consult_join(UUID) TO authenticated;

-- Point the existing appointment-confirmed notification at the video room.
CREATE OR REPLACE FUNCTION public.notify_appointment_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE patient_user UUID; doc_name TEXT;
BEGIN
  IF (TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed') THEN
    SELECT p.user_id INTO patient_user FROM public.patients p WHERE p.id = NEW.patient_id;
    SELECT pr.full_name INTO doc_name FROM public.doctors d JOIN public.profiles pr ON pr.user_id = d.user_id WHERE d.id = NEW.doctor_id;
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (patient_user, 'Appointment confirmed',
      'Dr. ' || COALESCE(doc_name, 'your doctor') || ' confirmed your appointment on ' || to_char(NEW.scheduled_at, 'Mon DD, YYYY HH24:MI') || '. Join the video call from InstantClinic at your slot time.',
      CASE WHEN NEW.visit_type = 'clinic' THEN '/patient' ELSE '/consult/' || NEW.id::text END);
  END IF;
  RETURN NEW;
END; $$;
