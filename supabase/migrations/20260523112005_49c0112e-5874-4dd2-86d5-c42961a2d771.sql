-- Add experience and MCI verified fields to doctors table
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS experience_years integer,
  ADD COLUMN IF NOT EXISTS mci_verified boolean NOT NULL DEFAULT false;

-- Update the public-doctors edge function to include these fields
-- (The edge function reads from doctors table so it will naturally include them after the type update)
