-- Break recursive RLS between patients <-> appointments by routing the
-- doctor's "I can see my patient" check through a SECURITY DEFINER helper.

CREATE OR REPLACE FUNCTION public.doctor_treats_patient(_doctor_user uuid, _patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    WHERE a.patient_id = _patient_id
      AND d.user_id = _doctor_user
  );
$$;

REVOKE ALL ON FUNCTION public.doctor_treats_patient(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.doctor_treats_patient(uuid, uuid) TO authenticated;

-- Replace recursive policy on patients
DROP POLICY IF EXISTS pat_select_doctor ON public.patients;
CREATE POLICY pat_select_doctor
ON public.patients
FOR SELECT
TO authenticated
USING (public.doctor_treats_patient(auth.uid(), id));

-- Replace recursive policy on patient_documents that has the same pattern
DROP POLICY IF EXISTS pd_doctor_select ON public.patient_documents;
CREATE POLICY pd_doctor_select
ON public.patient_documents
FOR SELECT
TO authenticated
USING (public.doctor_treats_patient(auth.uid(), patient_id));