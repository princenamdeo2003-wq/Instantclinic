DO $$ BEGIN
  CREATE TYPE public.appointment_visit_type AS ENUM ('online','clinic');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS visit_type public.appointment_visit_type NOT NULL DEFAULT 'online';