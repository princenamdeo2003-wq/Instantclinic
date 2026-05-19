
-- Trigger-only functions: revoke EXECUTE from everyone
REVOKE EXECUTE ON FUNCTION public.protect_doctor_status() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_new_prescription() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_indexnow_doctor_approved() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_appointment_message() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.guard_appointment_message_update() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_appointment_change() FROM anon, authenticated, public;
