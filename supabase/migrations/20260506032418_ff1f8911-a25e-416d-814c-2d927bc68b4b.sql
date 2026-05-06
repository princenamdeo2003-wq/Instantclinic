ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS clinic_map_url text,
  ADD COLUMN IF NOT EXISTS clinic_visit_hours text;