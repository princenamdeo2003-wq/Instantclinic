
-- 1) Strengthen doctors self-update policy with WITH CHECK
DROP POLICY IF EXISTS d_update_own ON public.doctors;
CREATE POLICY d_update_own ON public.doctors
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND mci_verified = (SELECT mci_verified FROM public.doctors WHERE user_id = auth.uid())
    AND status = (SELECT status FROM public.doctors WHERE user_id = auth.uid())
  );

-- 2) Normalize any existing prescription attachment_url values to bare object paths
UPDATE public.prescriptions
SET attachment_url = regexp_replace(
  regexp_replace(
    regexp_replace(attachment_url, '^https?://[^/]+/storage/v1/object/(public|sign)/prescriptions/', ''),
    '^prescriptions/', ''
  ),
  '\?.*$', ''
)
WHERE attachment_url IS NOT NULL AND attachment_url <> '';

-- 3) Revoke EXECUTE from anon/public on SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.doctor_treats_patient(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.patient_sees_doctor(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_chat_appointment(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_my_roles() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.public_stats() FROM anon, public;

-- Trigger-only functions: revoke from everyone except service_role
REVOKE EXECUTE ON FUNCTION public.notify_appointment_change() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.protect_doctor_status() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_new_prescription() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_indexnow_doctor_approved() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.guard_doctor_insert_mci() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.guard_doctor_self_update() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_appointment_message() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.guard_appointment_message_update() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.normalize_prescription_attachment() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
