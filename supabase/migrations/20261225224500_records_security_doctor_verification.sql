-- Records security + doctor verification display fixes (2026-12-25 audits:
-- audit-consent-records-2026-12-25 risks 2,3,5,6,7 and
-- doctor-verification-audit-2026-12-25 badge logic / missing council field).
--
-- Idempotent and safe to re-run. NOT live until the owner applies it.
-- Nobody is marked verified here: verification_status starts 'pending' for
-- every doctor; the owner sets 'verified' only after evidence review.
-- mci_verified is left untouched (legacy badge input, see client helper
-- src/lib/doctorVerification.ts).
--
-- APPLY ORDER WARNING (section 3): revoking SELECT on doctors.whatsapp_phone
-- breaks any client query that selects whatsapp_phone or select('*') on
-- doctors. Before applying, ship client changes for the known call sites
-- outside this change: src/pages/Doctor.tsx (select('*') own row + insert
-- .select()), src/pages/Admin.tsx (select('*')), src/pages/Patient.tsx and
-- src/pages/BookingConfirmed.tsx (whatsapp_phone selects -> use the
-- get_confirmed_doctor_contact RPC below). DoctorPublic already uses the RPC
-- with a pre-migration fallback.

-- ---------------------------------------------------------------------------
-- 1. Doctor verification fields
-- ---------------------------------------------------------------------------
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS registration_council text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_source text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'doctors_verification_status_check'
      AND conrelid = 'public.doctors'::regclass
  ) THEN
    ALTER TABLE public.doctors
      ADD CONSTRAINT doctors_verification_status_check
      CHECK (verification_status IN ('pending', 'verified', 'not_found', 'mismatch'));
  END IF;
END $$;

-- Doctors must not verify themselves: extend the existing self-update/insert
-- guards (which already protect mci_verified) to the new fields.
-- registration_council stays doctor-editable (factual, shown publicly);
-- verification_status / verified_at / verification_source are admin-only.
CREATE OR REPLACE FUNCTION public.guard_doctor_self_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    IF NEW.mci_verified IS DISTINCT FROM OLD.mci_verified THEN
      NEW.mci_verified := OLD.mci_verified;
    END IF;
    NEW.verification_status := OLD.verification_status;
    NEW.verified_at := OLD.verified_at;
    NEW.verification_source := OLD.verification_source;
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.guard_doctor_insert_mci()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    NEW.mci_verified := false;
    NEW.verification_status := 'pending';
    NEW.verified_at := NULL;
    NEW.verification_source := NULL;
  END IF;
  RETURN NEW;
END; $function$;

REVOKE EXECUTE ON FUNCTION public.guard_doctor_self_update() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.guard_doctor_insert_mci() FROM anon, authenticated, public;

-- ---------------------------------------------------------------------------
-- 2. Appointments: stop patient self-confirmation via direct INSERT.
--    Mirror the hospital_appointments pattern: own patient row, status
--    'pending', approved doctor, future slot. Booking normally goes through
--    the book-appointment edge function (service role, unaffected by RLS).
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "a_patient_insert" ON public.appointments;
CREATE POLICY "a_patient_insert" ON public.appointments FOR INSERT TO authenticated
  WITH CHECK (
    status = 'pending'
    AND scheduled_at > now()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = doctor_id AND d.status = 'approved'
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Doctor WhatsApp leak: RLS is row-level, so any authenticated user could
--    read whatsapp_phone of every approved doctor, bypassing the
--    confirmed-appointment UI gate. Column privileges fix it: revoke table
--    SELECT, grant SELECT on every column EXCEPT whatsapp_phone (private
--    contact) and verification_source (internal evidence note).
--    INSERT/UPDATE/DELETE privileges are untouched, so doctors can still
--    save their own WhatsApp number; reads go through the RPCs in section 4.
--    NOTE: columns added to doctors in future migrations will NOT be
--    readable by anon/authenticated until explicitly granted.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  cols text;
BEGIN
  SELECT string_agg(quote_ident(attname), ', ' ORDER BY attnum)
    INTO cols
    FROM pg_attribute
   WHERE attrelid = 'public.doctors'::regclass
     AND attnum > 0
     AND NOT attisdropped
     AND attname NOT IN ('whatsapp_phone', 'verification_source');
  EXECUTE 'REVOKE SELECT ON public.doctors FROM anon, authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.doctors TO anon, authenticated', cols);
END $$;

-- ---------------------------------------------------------------------------
-- 4. Contact RPCs (security definer) so legitimate reads keep working.
-- ---------------------------------------------------------------------------
-- Own doctor row contact (doctor dashboard).
CREATE OR REPLACE FUNCTION public.get_my_doctor_contact()
RETURNS TABLE (whatsapp_phone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT d.whatsapp_phone
  FROM public.doctors d
  WHERE d.user_id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_doctor_contact() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_doctor_contact() TO authenticated;

-- Doctor WhatsApp + profile phone, only for the doctor themself, an admin,
-- or a patient with a confirmed/completed appointment with that doctor.
-- Returns no row otherwise.
CREATE OR REPLACE FUNCTION public.get_confirmed_doctor_contact(_doctor_id uuid)
RETURNS TABLE (whatsapp_phone text, profile_phone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT d.whatsapp_phone, pr.phone
  FROM public.doctors d
  LEFT JOIN public.profiles pr ON pr.user_id = d.user_id
  WHERE d.id = _doctor_id
    AND (
      d.user_id = auth.uid()
      OR private.has_role(auth.uid(), 'admin')
      OR EXISTS (
        SELECT 1
        FROM public.appointments a
        JOIN public.patients p ON p.id = a.patient_id
        WHERE a.doctor_id = d.id
          AND p.user_id = auth.uid()
          AND a.status IN ('confirmed', 'completed')
      )
    );
$$;
REVOKE ALL ON FUNCTION public.get_confirmed_doctor_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_confirmed_doctor_contact(uuid) TO authenticated;

-- Own profile contact. Added to enable the deferred profiles fix below:
-- once every own-phone/email read uses this RPC, email/phone can be revoked
-- from authenticated the same way as whatsapp_phone above.
CREATE OR REPLACE FUNCTION public.get_my_profile_contact()
RETURNS TABLE (phone text, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT pr.phone, pr.email
  FROM public.profiles pr
  WHERE pr.user_id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_profile_contact() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_contact() TO authenticated;

-- DEFERRED (profiles email/phone): counterpart rows are readable by the
-- treating doctor / confirmed patient (p_select_doctor_of_patient,
-- p_select_doctor_via_appointment), so email+phone columns are exposed
-- row-wide. Column-revoking email/phone today would break own-profile reads
-- in src/pages/Doctor.tsx, src/pages/Patient.tsx, src/pages/Admin.tsx,
-- src/pages/Hospital.tsx, src/pages/BookingConfirmed.tsx and
-- src/components/hospital/HospitalAppointmentsCard.tsx. Exact fix once those
-- call sites use get_my_profile_contact() / get_confirmed_doctor_contact()
-- (and an admin/hospital contact RPC if still needed):
--   REVOKE SELECT ON public.profiles FROM anon, authenticated;
--   GRANT SELECT (id, user_id, full_name, created_at, updated_at)
--     ON public.profiles TO anon, authenticated;
-- (adjust the column list to the live profiles columns at that time.)

-- ---------------------------------------------------------------------------
-- 5. doctor-payment-qr bucket must be private (repo created it public=true;
--    a later migration dropped the public-read policy but never flipped the
--    bucket flag, so public URLs may still work).
-- ---------------------------------------------------------------------------
UPDATE storage.buckets SET public = false WHERE id = 'doctor-payment-qr';

-- ---------------------------------------------------------------------------
-- 6. Record access audit log: who viewed/downloaded which patient record.
--    Client inserts on view/download (graceful no-op before this applies).
--    Append-only: no update/delete policies. Readable by admin and by the
--    patient whose record it is.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.record_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  document_id text,
  action text NOT NULL CHECK (action IN ('view', 'download')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS record_access_log_patient_idx
  ON public.record_access_log (patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS record_access_log_user_idx
  ON public.record_access_log (user_id, created_at DESC);

ALTER TABLE public.record_access_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ral_insert_own" ON public.record_access_log;
CREATE POLICY "ral_insert_own" ON public.record_access_log
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      patient_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.patients p
        WHERE p.id = patient_id AND p.user_id = auth.uid()
      )
      OR private.doctor_treats_patient(auth.uid(), patient_id)
      OR private.has_role(auth.uid(), 'admin')
    )
  );

DROP POLICY IF EXISTS "ral_select_admin_or_patient" ON public.record_access_log;
CREATE POLICY "ral_select_admin_or_patient" ON public.record_access_log
  FOR SELECT TO authenticated
  USING (
    private.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.user_id = auth.uid()
    )
  );

REVOKE ALL ON public.record_access_log FROM anon;
GRANT SELECT, INSERT ON public.record_access_log TO authenticated;
