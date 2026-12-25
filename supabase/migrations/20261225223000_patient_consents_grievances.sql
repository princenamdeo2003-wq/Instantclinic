-- Patient consent records + grievance inbox (2026-12-25 safety work).
--
-- patient_consents: append-only record of versioned consent events
-- (telemedicine / privacy-data / video-call / terms-privacy / marketing).
-- No IP address or user-agent is collected. Users can insert and read only
-- their own rows; admins can read all. There are deliberately NO update or
-- delete policies, so consent history cannot be rewritten through the API.
--
-- grievances: public complaint form backing table. Anonymous and signed-in
-- visitors may INSERT only (no SELECT for either), so complainants cannot
-- read anyone's grievances; the client generates the row id and shows its
-- short form as the ticket reference. Admins (private.has_role pattern,
-- same as hospital_doctor_submissions) can read and update for triage.

-- ---------------------------------------------------------------------------
-- patient_consents
-- ---------------------------------------------------------------------------

CREATE TABLE public.patient_consents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  -- SET NULL (not CASCADE) so the consent record survives account deletion
  -- in anonymised form where retention is legally required.
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  consent_type TEXT NOT NULL CHECK (consent_type IN (
    'terms_privacy', 'telemedicine', 'privacy_data', 'video_call', 'marketing'
  )),
  version TEXT NOT NULL CHECK (char_length(version) BETWEEN 1 AND 64),
  guardian_declaration BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_patient_consents_user ON public.patient_consents(user_id, created_at DESC);
CREATE INDEX idx_patient_consents_appointment ON public.patient_consents(appointment_id)
  WHERE appointment_id IS NOT NULL;

GRANT SELECT, INSERT ON public.patient_consents TO authenticated;
GRANT ALL ON public.patient_consents TO service_role;

ALTER TABLE public.patient_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own consents"
ON public.patient_consents FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read own consents"
ON public.patient_consents FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins read all consents"
ON public.patient_consents FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

-- No UPDATE/DELETE policies: append-only.

-- ---------------------------------------------------------------------------
-- grievances
-- ---------------------------------------------------------------------------

CREATE TABLE public.grievances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  contact TEXT NOT NULL CHECK (char_length(btrim(contact)) BETWEEN 3 AND 200),
  category TEXT NOT NULL CHECK (category IN (
    'clinical_safety', 'billing', 'privacy', 'consent_withdrawal',
    'doctor_conduct', 'technical', 'other'
  )),
  appointment_ref TEXT CHECK (appointment_ref IS NULL OR char_length(appointment_ref) <= 120),
  description TEXT NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 5000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN (
    'open', 'acknowledged', 'in_progress', 'resolved', 'closed'
  )),
  admin_note TEXT,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_grievances_status ON public.grievances(status, created_at DESC);

-- INSERT only for the public; no SELECT grant to anon/authenticated, so the
-- form cannot be used to read grievances back. Admin triage goes through
-- the SELECT/UPDATE policies below (authenticated + has_role check).
GRANT INSERT ON public.grievances TO anon, authenticated;
GRANT SELECT, UPDATE ON public.grievances TO authenticated;
GRANT ALL ON public.grievances TO service_role;

ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a grievance"
ON public.grievances FOR INSERT TO anon, authenticated
WITH CHECK (
  status = 'open'
  AND admin_note IS NULL
  AND acknowledged_at IS NULL
  AND resolved_at IS NULL
  AND (user_id IS NULL OR user_id = auth.uid())
);

CREATE POLICY "Admins read grievances"
ON public.grievances FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update grievances"
ON public.grievances FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

-- No DELETE policy.

CREATE TRIGGER trg_grievances_updated_at
BEFORE UPDATE ON public.grievances
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
