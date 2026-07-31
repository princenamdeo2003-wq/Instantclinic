-- 1) Column-level grants: anon must not read the phone number
REVOKE ALL ON public.hospital_doctor_submissions FROM anon;
GRANT SELECT (id, hospital_id, full_name, specialty, qualifications, registration_no, experience_years, photo_url, consultation_fee, bio, status, created_at, updated_at)
  ON public.hospital_doctor_submissions TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospital_doctor_submissions TO authenticated;
GRANT ALL ON public.hospital_doctor_submissions TO service_role;

-- 2) Payment QR files: owner-only read (bucket is being switched to private)
DROP POLICY IF EXISTS "doctor_qr_owner_select" ON storage.objects;
CREATE POLICY "doctor_qr_owner_select"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'doctor-payment-qr'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);