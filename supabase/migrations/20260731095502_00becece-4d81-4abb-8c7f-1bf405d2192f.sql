ALTER TABLE public.hospital_doctor_submissions
  ADD COLUMN IF NOT EXISTS slot_minutes integer NOT NULL DEFAULT 15;

CREATE TABLE public.hospital_doctor_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.hospital_doctor_submissions(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

GRANT SELECT ON public.hospital_doctor_hours TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospital_doctor_hours TO authenticated;
GRANT ALL ON public.hospital_doctor_hours TO service_role;

ALTER TABLE public.hospital_doctor_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved manual doctor hours are public"
ON public.hospital_doctor_hours FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.hospital_doctor_submissions s
  JOIN public.hospitals h ON h.id = s.hospital_id
  WHERE s.id = hospital_doctor_hours.submission_id
    AND s.status = 'approved' AND h.status = 'approved'
));

CREATE POLICY "Hospital owners manage their doctor hours"
ON public.hospital_doctor_hours FOR ALL
TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id))
WITH CHECK (private.owns_hospital(auth.uid(), hospital_id));

CREATE TRIGGER hospital_doctor_hours_updated_at
BEFORE UPDATE ON public.hospital_doctor_hours
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.hospital_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.hospital_doctor_submissions(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  patient_user_id uuid NOT NULL,
  scheduled_at timestamptz NOT NULL,
  reason text,
  status public.appointment_status NOT NULL DEFAULT 'pending',
  hospital_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX hospital_appointments_slot_unique
  ON public.hospital_appointments (submission_id, scheduled_at)
  WHERE status <> 'cancelled';

CREATE INDEX hospital_appointments_hospital_idx ON public.hospital_appointments (hospital_id, scheduled_at);
CREATE INDEX hospital_appointments_patient_idx ON public.hospital_appointments (patient_user_id, scheduled_at);

GRANT SELECT, INSERT, UPDATE ON public.hospital_appointments TO authenticated;
GRANT ALL ON public.hospital_appointments TO service_role;

ALTER TABLE public.hospital_appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients view their own hospital appointments"
ON public.hospital_appointments FOR SELECT
TO authenticated
USING (patient_user_id = auth.uid());

CREATE POLICY "Patients book hospital appointments for themselves"
ON public.hospital_appointments FOR INSERT
TO authenticated
WITH CHECK (
  patient_user_id = auth.uid()
  AND status = 'pending'
  AND EXISTS (
    SELECT 1 FROM public.hospital_doctor_submissions s
    JOIN public.hospitals h ON h.id = s.hospital_id
    WHERE s.id = submission_id
      AND s.hospital_id = hospital_appointments.hospital_id
      AND s.status = 'approved' AND h.status = 'approved'
  )
);

CREATE POLICY "Patients cancel their own hospital appointments"
ON public.hospital_appointments FOR UPDATE
TO authenticated
USING (patient_user_id = auth.uid())
WITH CHECK (patient_user_id = auth.uid());

CREATE POLICY "Hospital owners view their appointments"
ON public.hospital_appointments FOR SELECT
TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id));

CREATE POLICY "Hospital owners manage their appointments"
ON public.hospital_appointments FOR UPDATE
TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id))
WITH CHECK (private.owns_hospital(auth.uid(), hospital_id));

CREATE POLICY "Admins view all hospital appointments"
ON public.hospital_appointments FOR SELECT
TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

CREATE TRIGGER hospital_appointments_updated_at
BEFORE UPDATE ON public.hospital_appointments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.guard_hospital_appointment_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.submission_id IS DISTINCT FROM OLD.submission_id
     OR NEW.hospital_id IS DISTINCT FROM OLD.hospital_id
     OR NEW.patient_user_id IS DISTINCT FROM OLD.patient_user_id THEN
    RAISE EXCEPTION 'Appointment ownership cannot be changed';
  END IF;
  IF NOT private.owns_hospital(auth.uid(), OLD.hospital_id)
     AND NOT private.has_role(auth.uid(), 'admin') THEN
    -- patients may only cancel
    NEW.scheduled_at := OLD.scheduled_at;
    NEW.hospital_note := OLD.hospital_note;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
      NEW.status := OLD.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_hospital_appointment_update_trg
BEFORE UPDATE ON public.hospital_appointments
FOR EACH ROW EXECUTE FUNCTION public.guard_hospital_appointment_update();

CREATE OR REPLACE FUNCTION public.notify_hospital_appointment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  owner_user uuid;
  doc_name text;
BEGIN
  SELECT h.owner_user_id, s.full_name INTO owner_user, doc_name
  FROM public.hospital_doctor_submissions s
  JOIN public.hospitals h ON h.id = s.hospital_id
  WHERE s.id = NEW.submission_id;

  IF TG_OP = 'INSERT' THEN
    IF owner_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, body, link)
      VALUES (owner_user, 'New appointment request',
        'A patient requested an appointment with Dr. ' || COALESCE(doc_name, '') || ' on ' || to_char(NEW.scheduled_at, 'Mon DD, YYYY HH24:MI'),
        '/hospital');
    END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (NEW.patient_user_id, 'Appointment ' || NEW.status,
      'Your appointment with Dr. ' || COALESCE(doc_name, '') || ' on ' || to_char(NEW.scheduled_at, 'Mon DD, YYYY HH24:MI') || ' is ' || NEW.status || '.',
      '/patient');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER notify_hospital_appointment_ins
AFTER INSERT ON public.hospital_appointments
FOR EACH ROW EXECUTE FUNCTION public.notify_hospital_appointment();

CREATE TRIGGER notify_hospital_appointment_upd
AFTER UPDATE ON public.hospital_appointments
FOR EACH ROW EXECUTE FUNCTION public.notify_hospital_appointment();

REVOKE ALL ON FUNCTION public.guard_hospital_appointment_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_hospital_appointment() FROM PUBLIC, anon, authenticated;