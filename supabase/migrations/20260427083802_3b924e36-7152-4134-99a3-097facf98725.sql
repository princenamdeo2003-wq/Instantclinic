
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS upi_id text,
  ADD COLUMN IF NOT EXISTS payment_qr_url text;

INSERT INTO storage.buckets (id, name, public)
VALUES ('doctor-payment-qr', 'doctor-payment-qr', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "doctor_qr_public_read" ON storage.objects;
CREATE POLICY "doctor_qr_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'doctor-payment-qr');

DROP POLICY IF EXISTS "doctor_qr_owner_insert" ON storage.objects;
CREATE POLICY "doctor_qr_owner_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'doctor-payment-qr'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "doctor_qr_owner_update" ON storage.objects;
CREATE POLICY "doctor_qr_owner_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'doctor-payment-qr'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "doctor_qr_owner_delete" ON storage.objects;
CREATE POLICY "doctor_qr_owner_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'doctor-payment-qr'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
