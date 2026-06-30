
CREATE OR REPLACE FUNCTION public.appointment_immutable_fields_match(
  _id uuid, _doctor_id uuid, _patient_id uuid, _scheduled_at timestamptz,
  _visit_type text, _doctor_notes text, _meeting_link text
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.id = _id
      AND a.doctor_id = _doctor_id
      AND a.patient_id = _patient_id
      AND a.scheduled_at = _scheduled_at
      AND a.visit_type::text = _visit_type
      AND a.doctor_notes IS NOT DISTINCT FROM _doctor_notes
      AND a.meeting_link IS NOT DISTINCT FROM _meeting_link
  );
$$;
REVOKE EXECUTE ON FUNCTION public.appointment_immutable_fields_match(uuid,uuid,uuid,timestamptz,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.appointment_immutable_fields_match(uuid,uuid,uuid,timestamptz,text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.appointment_doctor_patient_match(
  _id uuid, _doctor_id uuid, _patient_id uuid
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.id = _id AND a.doctor_id = _doctor_id AND a.patient_id = _patient_id
  );
$$;
REVOKE EXECUTE ON FUNCTION public.appointment_doctor_patient_match(uuid,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.appointment_doctor_patient_match(uuid,uuid,uuid) TO authenticated;

DROP POLICY IF EXISTS a_patient_update ON public.appointments;
CREATE POLICY a_patient_update ON public.appointments
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.patients p WHERE p.id = appointments.patient_id AND p.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.patients p WHERE p.id = appointments.patient_id AND p.user_id = auth.uid())
  AND status = 'cancelled'::appointment_status
  AND public.appointment_immutable_fields_match(
        id, doctor_id, patient_id, scheduled_at, visit_type::text, doctor_notes, meeting_link
      )
);

DROP POLICY IF EXISTS a_doctor_update ON public.appointments;
CREATE POLICY a_doctor_update ON public.appointments
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
  AND public.appointment_doctor_patient_match(id, doctor_id, patient_id)
);
