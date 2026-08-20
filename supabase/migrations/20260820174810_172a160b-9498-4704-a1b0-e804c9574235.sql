DROP VIEW IF EXISTS public.public_doctor_reviews;

CREATE OR REPLACE FUNCTION public.doctor_public_reviews(_doctor uuid)
RETURNS TABLE(id uuid, doctor_id uuid, rating integer, comment text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.doctor_id, r.rating, r.comment, r.created_at
  FROM public.doctor_reviews r
  WHERE r.doctor_id = _doctor
  ORDER BY r.created_at DESC
$$;

REVOKE ALL ON FUNCTION public.doctor_public_reviews(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.doctor_public_reviews(uuid) TO anon, authenticated;