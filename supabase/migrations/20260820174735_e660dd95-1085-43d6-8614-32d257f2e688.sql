DROP POLICY IF EXISTS "Reviews readable without patient identity" ON public.doctor_reviews;

CREATE POLICY "Reviewers and admins can read reviews"
ON public.doctor_reviews
FOR SELECT
TO authenticated
USING (auth.uid() = patient_user_id OR private.has_role(auth.uid(), 'admin'::app_role));

REVOKE SELECT ON public.doctor_reviews FROM anon;
GRANT SELECT ON public.doctor_reviews TO authenticated;

CREATE OR REPLACE VIEW public.public_doctor_reviews
WITH (security_invoker = off, security_barrier = true) AS
SELECT id, doctor_id, rating, comment, created_at
FROM public.doctor_reviews;

GRANT SELECT ON public.public_doctor_reviews TO anon, authenticated;