
-- 1. Add photo_url column to doctors
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS photo_url text;

-- 2. Create public bucket for doctor photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('doctor-photos', 'doctor-photos', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage policies: public read, owner-only write/update/delete
DROP POLICY IF EXISTS "doctor_photos_public_read" ON storage.objects;
CREATE POLICY "doctor_photos_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'doctor-photos');

DROP POLICY IF EXISTS "doctor_photos_owner_insert" ON storage.objects;
CREATE POLICY "doctor_photos_owner_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'doctor-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "doctor_photos_owner_update" ON storage.objects;
CREATE POLICY "doctor_photos_owner_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'doctor-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "doctor_photos_owner_delete" ON storage.objects;
CREATE POLICY "doctor_photos_owner_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'doctor-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
