
-- 1) Restrict public review reads to non-identifying columns
DROP POLICY IF EXISTS "Reviews are publicly readable" ON public.doctor_reviews;
CREATE POLICY "Reviews readable without patient identity"
  ON public.doctor_reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE SELECT ON public.doctor_reviews FROM anon, authenticated;
GRANT SELECT (id, doctor_id, rating, comment, created_at, updated_at)
  ON public.doctor_reviews TO anon, authenticated;
GRANT ALL ON public.doctor_reviews TO service_role;

-- 2) Remove the SECURITY DEFINER function callable by signed-in users
DROP FUNCTION IF EXISTS public.my_doctor_review(uuid);

CREATE OR REPLACE VIEW public.my_doctor_reviews AS
  SELECT r.id, r.doctor_id, r.rating, r.comment, r.created_at
  FROM public.doctor_reviews r
  WHERE r.patient_user_id = auth.uid();

GRANT SELECT ON public.my_doctor_reviews TO authenticated;
