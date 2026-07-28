REVOKE EXECUTE ON FUNCTION public.assign_clinic_token() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.doctor_review_stats(uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_my_roles() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.public_stats() FROM PUBLIC, anon, authenticated;