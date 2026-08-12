
DROP VIEW IF EXISTS public.my_doctor_reviews;

CREATE OR REPLACE FUNCTION private.my_doctor_review(_doctor uuid)
RETURNS TABLE(id uuid, rating integer, comment text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.rating, r.comment
  FROM public.doctor_reviews r
  WHERE r.doctor_id = _doctor
    AND r.patient_user_id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.my_doctor_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.my_doctor_review(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_doctor_review(_doctor uuid)
RETURNS TABLE(id uuid, rating integer, comment text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT * FROM private.my_doctor_review(_doctor);
$$;

REVOKE ALL ON FUNCTION public.my_doctor_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_doctor_review(uuid) TO authenticated;
