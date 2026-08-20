CREATE OR REPLACE FUNCTION public.doctor_public_reviews(_doctor uuid)
RETURNS TABLE(id uuid, doctor_id uuid, rating integer, comment text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT r.id, r.doctor_id, r.rating, r.comment, r.created_at
  FROM public.doctor_reviews r
  WHERE r.doctor_id = _doctor
  ORDER BY r.created_at DESC
$$;

CREATE POLICY "Public can read non-identifying review columns"
ON public.doctor_reviews
FOR SELECT
TO anon, authenticated
USING (true);

REVOKE SELECT ON public.doctor_reviews FROM anon, authenticated;
GRANT SELECT (id, doctor_id, rating, comment, created_at) ON public.doctor_reviews TO anon;
GRANT SELECT (id, doctor_id, rating, comment, created_at, patient_user_id) ON public.doctor_reviews TO authenticated;