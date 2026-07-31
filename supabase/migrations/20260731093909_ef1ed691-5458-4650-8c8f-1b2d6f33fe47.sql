CREATE TABLE public.hospital_doctor_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  specialty TEXT,
  qualifications TEXT NOT NULL,
  registration_no TEXT,
  experience_years INTEGER,
  phone TEXT,
  photo_url TEXT,
  consultation_fee NUMERIC,
  bio TEXT,
  status doctor_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_hds_hospital ON public.hospital_doctor_submissions(hospital_id);
CREATE INDEX idx_hds_status ON public.hospital_doctor_submissions(status);

GRANT SELECT ON public.hospital_doctor_submissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospital_doctor_submissions TO authenticated;
GRANT ALL ON public.hospital_doctor_submissions TO service_role;

ALTER TABLE public.hospital_doctor_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view approved hospital doctors"
ON public.hospital_doctor_submissions FOR SELECT
USING (
  status = 'approved'
  AND EXISTS (SELECT 1 FROM public.hospitals h WHERE h.id = hospital_id AND h.status = 'approved')
);

CREATE POLICY "Owners can view their submissions"
ON public.hospital_doctor_submissions FOR SELECT TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id));

CREATE POLICY "Admins can view all submissions"
ON public.hospital_doctor_submissions FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners can add submissions"
ON public.hospital_doctor_submissions FOR INSERT TO authenticated
WITH CHECK (private.owns_hospital(auth.uid(), hospital_id) AND status = 'pending');

CREATE POLICY "Owners can update pending submissions"
ON public.hospital_doctor_submissions FOR UPDATE TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id) AND status <> 'approved')
WITH CHECK (private.owns_hospital(auth.uid(), hospital_id));

CREATE POLICY "Owners can delete their submissions"
ON public.hospital_doctor_submissions FOR DELETE TO authenticated
USING (private.owns_hospital(auth.uid(), hospital_id));

CREATE POLICY "Admins manage submissions"
ON public.hospital_doctor_submissions FOR ALL TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.guard_hospital_doctor_submission_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending';
      NEW.admin_note := NULL;
    ELSE
      NEW.status := OLD.status;
      NEW.admin_note := OLD.admin_note;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_hds_guard_status
BEFORE INSERT OR UPDATE ON public.hospital_doctor_submissions
FOR EACH ROW EXECUTE FUNCTION public.guard_hospital_doctor_submission_status();

CREATE TRIGGER trg_hds_updated_at
BEFORE UPDATE ON public.hospital_doctor_submissions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();