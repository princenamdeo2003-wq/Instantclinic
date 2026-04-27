-- Add attachment column to prescriptions for uploaded prescription files (e.g. scanned/handwritten or PDF copies)
ALTER TABLE public.prescriptions
  ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- Private storage bucket for prescription attachments (PDF/JPG/PNG)
INSERT INTO storage.buckets (id, name, public)
VALUES ('prescriptions', 'prescriptions', false)
ON CONFLICT (id) DO NOTHING;

-- Doctors can upload files inside their own folder (path = "<doctor.user_id>/...")
CREATE POLICY "doctors upload own prescription files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'prescriptions'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Doctors can update/delete their own files
CREATE POLICY "doctors update own prescription files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'prescriptions'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "doctors delete own prescription files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'prescriptions'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Doctors can read their own files; patients can read files for their own prescriptions
CREATE POLICY "doctors read own prescription files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'prescriptions'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "patients read their prescription files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'prescriptions'
  AND EXISTS (
    SELECT 1
    FROM public.prescriptions rx
    JOIN public.patients p ON p.id = rx.patient_id
    WHERE p.user_id = auth.uid()
      AND rx.attachment_url LIKE '%' || storage.objects.name
  )
);