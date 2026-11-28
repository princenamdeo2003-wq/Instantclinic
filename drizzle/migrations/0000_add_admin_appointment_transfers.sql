CREATE TABLE public.appointment_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  from_doctor_id UUID NOT NULL REFERENCES public.doctors(id),
  to_doctor_id UUID NOT NULL REFERENCES public.doctors(id),
  previous_scheduled_at TIMESTAMPTZ NOT NULL,
  new_scheduled_at TIMESTAMPTZ NOT NULL,
  transferred_by UUID NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.appointment_transfers TO authenticated;
GRANT ALL ON public.appointment_transfers TO service_role;

ALTER TABLE public.appointment_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view appointment transfers"
ON public.appointment_transfers
FOR SELECT
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

CREATE INDEX appointment_transfers_appointment_idx
ON public.appointment_transfers (appointment_id, created_at DESC);

CREATE UNIQUE INDEX appointments_one_active_slot_per_doctor
ON public.appointments (doctor_id, scheduled_at)
WHERE status IN ('pending', 'confirmed');

CREATE OR REPLACE FUNCTION public.admin_transfer_appointment(
  _appointment_id UUID,
  _new_doctor_id UUID,
  _new_scheduled_at TIMESTAMPTZ,
  _note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _appointment public.appointments%ROWTYPE;
  _new_doctor public.doctors%ROWTYPE;
  _patient_user_id UUID;
  _patient_name TEXT;
  _new_doctor_name TEXT;
  _clean_note TEXT;
  _display_time TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can transfer appointments.';
  END IF;

  IF _appointment_id IS NULL OR _new_doctor_id IS NULL OR _new_scheduled_at IS NULL THEN
    RAISE EXCEPTION 'Appointment, replacement doctor and new time are required.';
  END IF;

  IF _new_scheduled_at <= now() THEN
    RAISE EXCEPTION 'Choose a future appointment time.';
  END IF;

  _clean_note := NULLIF(btrim(_note), '');
  IF char_length(_clean_note) > 500 THEN
    RAISE EXCEPTION 'Transfer note must be 500 characters or fewer.';
  END IF;

  SELECT * INTO _appointment
  FROM public.appointments
  WHERE id = _appointment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Appointment not found.';
  END IF;

  IF _appointment.status <> 'pending' OR _appointment.scheduled_at > now() THEN
    RAISE EXCEPTION 'Only overdue pending appointments can be transferred.';
  END IF;

  IF _appointment.doctor_id = _new_doctor_id THEN
    RAISE EXCEPTION 'Choose a different doctor.';
  END IF;

  SELECT * INTO _new_doctor
  FROM public.doctors
  WHERE id = _new_doctor_id AND status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The replacement doctor is not approved or does not exist.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.appointments
    WHERE doctor_id = _new_doctor_id
      AND scheduled_at = _new_scheduled_at
      AND status IN ('pending', 'confirmed')
      AND id <> _appointment_id
  ) THEN
    RAISE EXCEPTION 'The selected doctor already has an appointment at that time.';
  END IF;

  INSERT INTO public.appointment_transfers (
    appointment_id,
    from_doctor_id,
    to_doctor_id,
    previous_scheduled_at,
    new_scheduled_at,
    transferred_by,
    note
  ) VALUES (
    _appointment.id,
    _appointment.doctor_id,
    _new_doctor_id,
    _appointment.scheduled_at,
    _new_scheduled_at,
    auth.uid(),
    _clean_note
  );

  UPDATE public.appointments
  SET doctor_id = _new_doctor_id,
      scheduled_at = _new_scheduled_at,
      status = 'pending',
      meeting_link = NULL,
      doctor_notes = NULL,
      token_number = NULL
  WHERE id = _appointment_id;

  SELECT p.user_id, pr.full_name
  INTO _patient_user_id, _patient_name
  FROM public.patients p
  LEFT JOIN public.profiles pr ON pr.user_id = p.user_id
  WHERE p.id = _appointment.patient_id;

  SELECT pr.full_name INTO _new_doctor_name
  FROM public.profiles pr
  WHERE pr.user_id = _new_doctor.user_id;

  _display_time := to_char(_new_scheduled_at AT TIME ZONE 'Asia/Kolkata', 'Mon DD, YYYY HH24:MI') || ' IST';

  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (
    _patient_user_id,
    'Appointment transferred',
    'Your appointment has been transferred to Dr. ' || COALESCE(_new_doctor_name, 'your replacement doctor')
      || ' for ' || _display_time || '. It is awaiting the doctor''s confirmation.',
    '/patient'
  );

  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (
    _new_doctor.user_id,
    'Transferred appointment needs confirmation',
    'A transferred appointment with ' || COALESCE(_patient_name, 'a patient')
      || ' on ' || _display_time || ' needs your confirmation.',
    '/doctor'
  );
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'The selected doctor already has an appointment at that time.';
END;
$$;

REVOKE ALL ON FUNCTION public.admin_transfer_appointment(UUID, UUID, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_transfer_appointment(UUID, UUID, TIMESTAMPTZ, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_transfer_appointment(UUID, UUID, TIMESTAMPTZ, TEXT) TO service_role;