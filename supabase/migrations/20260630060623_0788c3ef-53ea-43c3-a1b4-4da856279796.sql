
-- 1) Lock doctor INSERT to users who have been granted the doctor role by an admin
DROP POLICY IF EXISTS d_insert_own ON public.doctors;
CREATE POLICY d_insert_own ON public.doctors
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'doctor'));

-- 2) Prevent doctors from self-certifying as MCI verified
CREATE OR REPLACE FUNCTION public.guard_doctor_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    -- mci_verified is admin-only
    IF NEW.mci_verified IS DISTINCT FROM OLD.mci_verified THEN
      NEW.mci_verified := OLD.mci_verified;
    END IF;
    -- status is already protected by protect_doctor_status, keep that
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_doctor_self_update ON public.doctors;
CREATE TRIGGER trg_guard_doctor_self_update
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.guard_doctor_self_update();

-- Also defend on INSERT: nobody can set mci_verified=true on creation
CREATE OR REPLACE FUNCTION public.guard_doctor_insert_mci()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.mci_verified := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_doctor_insert_mci ON public.doctors;
CREATE TRIGGER trg_guard_doctor_insert_mci
  BEFORE INSERT ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.guard_doctor_insert_mci();

-- 3) Remove client-side INSERT on notifications; only server-side SECURITY DEFINER
--    functions (and service role) may create notifications.
DROP POLICY IF EXISTS n_insert_self ON public.notifications;
