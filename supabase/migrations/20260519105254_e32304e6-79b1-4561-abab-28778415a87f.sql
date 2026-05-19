CREATE OR REPLACE FUNCTION public.public_stats()
RETURNS TABLE(patients_count bigint, doctors_count bigint, appointments_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT COUNT(*) FROM public.patients),
    (SELECT COUNT(*) FROM public.doctors WHERE status = 'approved'),
    (SELECT COUNT(*) FROM public.appointments WHERE status IN ('confirmed','completed'));
$$;

GRANT EXECUTE ON FUNCTION public.public_stats() TO anon, authenticated;