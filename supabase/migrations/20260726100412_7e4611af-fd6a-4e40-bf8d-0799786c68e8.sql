
CREATE OR REPLACE FUNCTION public.patient_had_appointment_with_doctor(_user uuid, _doctor uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.appointments a
    JOIN public.patients p ON p.id = a.patient_id
    WHERE a.doctor_id = _doctor
      AND p.user_id = _user
      AND a.status IN ('confirmed','completed')
  );
$$;

REVOKE ALL ON FUNCTION public.patient_had_appointment_with_doctor(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.patient_had_appointment_with_doctor(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.doctor_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_user_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, patient_user_id)
);

CREATE INDEX idx_doctor_reviews_doctor ON public.doctor_reviews(doctor_id);

GRANT SELECT ON public.doctor_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doctor_reviews TO authenticated;
GRANT ALL ON public.doctor_reviews TO service_role;

ALTER TABLE public.doctor_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews are publicly readable"
ON public.doctor_reviews FOR SELECT
USING (true);

CREATE POLICY "Patients can review doctors they consulted"
ON public.doctor_reviews FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = patient_user_id
  AND public.patient_had_appointment_with_doctor(auth.uid(), doctor_id)
);

CREATE POLICY "Patients can update their own review"
ON public.doctor_reviews FOR UPDATE TO authenticated
USING (auth.uid() = patient_user_id)
WITH CHECK (auth.uid() = patient_user_id);

CREATE POLICY "Patients can delete their own review"
ON public.doctor_reviews FOR DELETE TO authenticated
USING (auth.uid() = patient_user_id);

CREATE POLICY "Admins can delete any review"
ON public.doctor_reviews FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_doctor_reviews_updated_at
BEFORE UPDATE ON public.doctor_reviews
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.doctor_review_stats(_doctor_ids uuid[])
RETURNS TABLE(doctor_id uuid, avg_rating numeric, review_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT r.doctor_id, ROUND(AVG(r.rating)::numeric, 1), COUNT(*)
  FROM public.doctor_reviews r
  WHERE r.doctor_id = ANY(_doctor_ids)
  GROUP BY r.doctor_id;
$$;

REVOKE ALL ON FUNCTION public.doctor_review_stats(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.doctor_review_stats(uuid[]) TO anon, authenticated, service_role;
