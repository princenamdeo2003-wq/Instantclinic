
-- Rebuild dependent view without sensitive columns
DROP VIEW IF EXISTS public.public_doctor_directory;

-- 1. Payment methods table
CREATE TABLE IF NOT EXISTS public.doctor_payment_methods (
  doctor_id uuid PRIMARY KEY REFERENCES public.doctors(id) ON DELETE CASCADE,
  upi_id text,
  payment_qr_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.doctor_payment_methods (doctor_id, upi_id, payment_qr_url)
SELECT id, upi_id, payment_qr_url
FROM public.doctors
WHERE upi_id IS NOT NULL OR payment_qr_url IS NOT NULL
ON CONFLICT (doctor_id) DO NOTHING;

ALTER TABLE public.doctors DROP COLUMN IF EXISTS upi_id;
ALTER TABLE public.doctors DROP COLUMN IF EXISTS payment_qr_url;

-- Recreate view without sensitive columns
CREATE VIEW public.public_doctor_directory AS
SELECT d.id, d.specialty, d.address, d.photo_url, d.consultation_fee,
       d.qualifications, d.bio, d.registration_no, d.slot_minutes,
       p.full_name
FROM public.doctors d
LEFT JOIN public.profiles p ON p.user_id = d.user_id
WHERE d.status = 'approved'::doctor_status;

ALTER TABLE public.doctor_payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY dpm_owner_select ON public.doctor_payment_methods
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY dpm_owner_insert ON public.doctor_payment_methods
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dpm_owner_update ON public.doctor_payment_methods
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dpm_owner_delete ON public.doctor_payment_methods
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dpm_admin_all ON public.doctor_payment_methods
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_dpm_updated_at
  BEFORE UPDATE ON public.doctor_payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Tighten doctor_treats_patient
CREATE OR REPLACE FUNCTION public.doctor_treats_patient(_doctor_user uuid, _patient_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    WHERE a.patient_id = _patient_id
      AND d.user_id = _doctor_user
      AND a.status IN ('confirmed','completed')
  );
$$;

-- 3. Profiles policy
CREATE OR REPLACE FUNCTION public.patient_sees_doctor(_patient_user uuid, _doctor_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    JOIN public.patients p ON p.id = a.patient_id
    WHERE d.user_id = _doctor_user
      AND p.user_id = _patient_user
      AND a.status IN ('confirmed','completed')
  );
$$;

DROP POLICY IF EXISTS p_select_approved_doctor ON public.profiles;
CREATE POLICY p_select_doctor_via_appointment ON public.profiles
  FOR SELECT TO authenticated
  USING (public.patient_sees_doctor(auth.uid(), user_id));

-- 4. Storage policy for patient docs
DROP POLICY IF EXISTS "patient docs read doctor" ON storage.objects;
CREATE POLICY "patient docs read doctor" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'patient-documents'
    AND EXISTS (
      SELECT 1 FROM public.appointments a
      JOIN public.doctors d ON d.id = a.doctor_id
      JOIN public.patients p ON p.id = a.patient_id
      WHERE d.user_id = auth.uid()
        AND (p.user_id)::text = (storage.foldername(objects.name))[1]
        AND a.status IN ('confirmed','completed')
    )
  );

-- 5. Disable bucket listing for public buckets
DROP POLICY IF EXISTS doctor_photos_public_read ON storage.objects;
DROP POLICY IF EXISTS doctor_qr_public_read ON storage.objects;

-- 6. Revoke helpers from anon
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_my_roles() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.doctor_treats_patient(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_chat_appointment(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.patient_sees_doctor(uuid, uuid) FROM anon, public;
