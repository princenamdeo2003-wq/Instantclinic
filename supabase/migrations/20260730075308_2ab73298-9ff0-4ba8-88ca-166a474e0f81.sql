-- 1. SECURITY DEFINER -> INVOKER for the remaining client-callable RPCs
ALTER FUNCTION public.call_next_token(date) SECURITY INVOKER;
ALTER FUNCTION public.reset_token_queue() SECURITY INVOKER;
ALTER FUNCTION public.patient_had_appointment_with_doctor(uuid, uuid) SECURITY INVOKER;

-- 2. doctor_reviews: hide reviewer identity from anonymous visitors
REVOKE SELECT ON public.doctor_reviews FROM anon;
GRANT SELECT (id, doctor_id, rating, comment, created_at, updated_at) ON public.doctor_reviews TO anon;

-- 3. hospitals: hide phone/email from anonymous visitors
REVOKE SELECT ON public.hospitals FROM anon;
GRANT SELECT (
  id, owner_user_id, name, kind, description, city, address, website,
  logo_url, instagram_url, facebook_url, youtube_url, status, created_at, updated_at
) ON public.hospitals TO anon;
