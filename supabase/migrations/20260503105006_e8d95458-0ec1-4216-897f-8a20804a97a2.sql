-- Trigger-only functions: revoke from everyone (triggers run as owner regardless)
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_doctor_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_appointment_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_prescription() FROM PUBLIC, anon, authenticated;

-- Functions referenced by RLS policies: revoke from anon/public, keep for authenticated
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.doctor_treats_patient(uuid, uuid) FROM PUBLIC, anon;

-- get_my_roles: only the current user needs it
REVOKE EXECUTE ON FUNCTION public.get_my_roles() FROM PUBLIC, anon;