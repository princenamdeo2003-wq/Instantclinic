-- Tighten prescriptions storage RLS: replace LIKE-based patient read policy
-- with an exact-path match against the prescription's attachment_url.

DROP POLICY IF EXISTS "patients read their prescription files" ON storage.objects;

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
      AND rx.attachment_url IS NOT NULL
      AND (
        rx.attachment_url = objects.name
        OR rx.attachment_url = 'prescriptions/' || objects.name
      )
  )
);