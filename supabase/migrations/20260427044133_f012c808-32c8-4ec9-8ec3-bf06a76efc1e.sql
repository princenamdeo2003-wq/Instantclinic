-- 1. Extend patients table with detailed health profile fields
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS blood_group TEXT,
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC,
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC,
  ADD COLUMN IF NOT EXISTS allergies TEXT,
  ADD COLUMN IF NOT EXISTS chronic_conditions TEXT,
  ADD COLUMN IF NOT EXISTS current_medications TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT;

-- 2. Document kind enum
DO $$ BEGIN
  CREATE TYPE public.patient_document_kind AS ENUM ('old_prescription', 'lab_report', 'medicine_photo', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. patient_documents table
CREATE TABLE IF NOT EXISTS public.patient_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  kind public.patient_document_kind NOT NULL DEFAULT 'other',
  label TEXT,
  notes TEXT,
  file_path TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patient_documents_patient_id ON public.patient_documents(patient_id);

ALTER TABLE public.patient_documents ENABLE ROW LEVEL SECURITY;

-- updated_at trigger
DROP TRIGGER IF EXISTS trg_patient_documents_updated_at ON public.patient_documents;
CREATE TRIGGER trg_patient_documents_updated_at
BEFORE UPDATE ON public.patient_documents
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Patients manage their own documents
CREATE POLICY "pd_patient_select" ON public.patient_documents
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_documents.patient_id AND p.user_id = auth.uid()));

CREATE POLICY "pd_patient_insert" ON public.patient_documents
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_documents.patient_id AND p.user_id = auth.uid()));

CREATE POLICY "pd_patient_update" ON public.patient_documents
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_documents.patient_id AND p.user_id = auth.uid()));

CREATE POLICY "pd_patient_delete" ON public.patient_documents
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_documents.patient_id AND p.user_id = auth.uid()));

-- Doctors that have an appointment with the patient can read their documents
CREATE POLICY "pd_doctor_select" ON public.patient_documents
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    WHERE a.patient_id = patient_documents.patient_id
      AND d.user_id = auth.uid()
  )
);

-- 4. Private storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('patient-documents', 'patient-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies. File path convention: "<patient.user_id>/..."
CREATE POLICY "patient docs upload own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'patient-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "patient docs update own"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'patient-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "patient docs delete own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'patient-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "patient docs read own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'patient-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Doctors can read patient docs when they have an appointment with the owner
CREATE POLICY "patient docs read doctor"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'patient-documents'
  AND EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    JOIN public.patients p ON p.id = a.patient_id
    WHERE d.user_id = auth.uid()
      AND p.user_id::text = (storage.foldername(storage.objects.name))[1]
  )
);