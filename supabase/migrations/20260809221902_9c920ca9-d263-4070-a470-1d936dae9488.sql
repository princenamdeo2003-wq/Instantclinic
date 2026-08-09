REVOKE SELECT ON public.doctor_reviews FROM anon, authenticated;

GRANT SELECT (id, doctor_id, rating, comment, created_at, updated_at) ON public.doctor_reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.doctor_reviews TO authenticated;
GRANT ALL ON public.doctor_reviews TO service_role;

CREATE OR REPLACE FUNCTION public.my_doctor_review(_doctor uuid)
RETURNS TABLE(id uuid, rating integer, comment text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT r.id, r.rating, r.comment
  FROM public.doctor_reviews r
  WHERE r.doctor_id = _doctor
    AND r.patient_user_id = auth.uid()
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.my_doctor_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_doctor_review(uuid) TO authenticated;