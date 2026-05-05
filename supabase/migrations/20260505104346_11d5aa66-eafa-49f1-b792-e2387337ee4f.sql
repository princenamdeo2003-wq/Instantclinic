
REVOKE EXECUTE ON FUNCTION public.can_chat_appointment(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_appointment_message() FROM PUBLIC, anon, authenticated;
