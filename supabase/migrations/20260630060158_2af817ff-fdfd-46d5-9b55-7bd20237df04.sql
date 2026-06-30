-- 1) Appointments UPDATE: lock down patient & doctor WITH CHECK clauses
DROP POLICY IF EXISTS a_patient_update ON public.appointments;
CREATE POLICY a_patient_update ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.patients p
            WHERE p.id = appointments.patient_id AND p.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.patients p
            WHERE p.id = appointments.patient_id AND p.user_id = auth.uid())
    AND status = 'cancelled'::appointment_status
    AND doctor_id  = (SELECT a0.doctor_id  FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND patient_id = (SELECT a0.patient_id FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND scheduled_at = (SELECT a0.scheduled_at FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND visit_type   = (SELECT a0.visit_type   FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND doctor_notes IS NOT DISTINCT FROM
        (SELECT a0.doctor_notes FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND meeting_link IS NOT DISTINCT FROM
        (SELECT a0.meeting_link FROM public.appointments a0 WHERE a0.id = appointments.id)
  );

DROP POLICY IF EXISTS a_doctor_update ON public.appointments;
CREATE POLICY a_doctor_update ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.doctors d
            WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.doctors d
            WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
    AND doctor_id  = (SELECT a0.doctor_id  FROM public.appointments a0 WHERE a0.id = appointments.id)
    AND patient_id = (SELECT a0.patient_id FROM public.appointments a0 WHERE a0.id = appointments.id)
  );

-- 2) Prescriptions: require a confirmed/completed appointment
DROP POLICY IF EXISTS rx_doctor_insert ON public.prescriptions;
CREATE POLICY rx_doctor_insert ON public.prescriptions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.doctors d
            WHERE d.id = prescriptions.doctor_id AND d.user_id = auth.uid())
    AND prescriptions.appointment_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = prescriptions.appointment_id
        AND a.doctor_id  = prescriptions.doctor_id
        AND a.patient_id = prescriptions.patient_id
        AND a.status IN ('confirmed'::appointment_status, 'completed'::appointment_status)
    )
  );

-- 3) user_roles: only allow self-insert of 'patient' role
DROP POLICY IF EXISTS r_self_insert ON public.user_roles;
CREATE POLICY r_self_insert ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'patient'::app_role
  );

-- 4) Revoke anon EXECUTE on public_stats (SECURITY DEFINER).
REVOKE EXECUTE ON FUNCTION public.public_stats() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.public_stats() FROM anon;
GRANT  EXECUTE ON FUNCTION public.public_stats() TO authenticated, service_role;

-- 5) Public bucket listing: drop broad SELECT policy on blog-images.
DROP POLICY IF EXISTS blog_images_public_read ON storage.objects;
DROP POLICY IF EXISTS doctor_photos_public_read ON storage.objects;
DROP POLICY IF EXISTS doctor_qr_public_read ON storage.objects;

-- 6) Prescriptions storage path: normalise attachment_url and tighten policy.
CREATE OR REPLACE FUNCTION public.normalize_prescription_attachment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v text;
BEGIN
  v := NEW.attachment_url;
  IF v IS NULL OR v = '' THEN
    NEW.attachment_url := NULL;
    RETURN NEW;
  END IF;
  v := regexp_replace(v, '^https?://[^/]+/storage/v1/object/(public|sign)/prescriptions/', '');
  v := regexp_replace(v, '^prescriptions/', '');
  v := regexp_replace(v, '\?.*$', '');
  NEW.attachment_url := v;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prescriptions_normalize_attachment ON public.prescriptions;
CREATE TRIGGER prescriptions_normalize_attachment
  BEFORE INSERT OR UPDATE OF attachment_url ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.normalize_prescription_attachment();

UPDATE public.prescriptions
SET attachment_url = regexp_replace(
  regexp_replace(attachment_url,
    '^https?://[^/]+/storage/v1/object/(public|sign)/prescriptions/', ''),
  '^prescriptions/', '')
WHERE attachment_url IS NOT NULL;

DROP POLICY IF EXISTS "patients read their prescription files" ON storage.objects;
CREATE POLICY "patients read their prescription files"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'prescriptions'
  AND EXISTS (
    SELECT 1
    FROM public.prescriptions rx
    JOIN public.patients p ON p.id = rx.patient_id
    WHERE p.user_id = auth.uid()
      AND rx.attachment_url IS NOT NULL
      AND rx.attachment_url = storage.objects.name
  )
);

-- 7) Realtime: topic-scoped restrictive policy for appointment chat channels
DROP POLICY IF EXISTS appt_chat_topic_scoped ON realtime.messages;
CREATE POLICY appt_chat_topic_scoped ON realtime.messages
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (
    topic NOT LIKE 'appt-chat-%'
    OR public.can_chat_appointment(
         auth.uid(),
         NULLIF(substring(topic FROM 'appt-chat-(.*)$'), '')::uuid
       )
  )
  WITH CHECK (
    topic NOT LIKE 'appt-chat-%'
    OR public.can_chat_appointment(
         auth.uid(),
         NULLIF(substring(topic FROM 'appt-chat-(.*)$'), '')::uuid
       )
  );