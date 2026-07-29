CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, anon, service_role;

ALTER FUNCTION public.has_role(uuid, app_role) SET SCHEMA private;
ALTER FUNCTION public.owns_hospital(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.doctor_treats_patient(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.can_chat_appointment(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.patient_sees_doctor(uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.appointment_doctor_patient_match(uuid, uuid, uuid) SET SCHEMA private;
ALTER FUNCTION public.appointment_immutable_fields_match(uuid, uuid, uuid, timestamptz, text, text, text) SET SCHEMA private;

-- keep policy evaluation working (policies run as the invoking role)
GRANT EXECUTE ON FUNCTION private.has_role(uuid, app_role) TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION private.owns_hospital(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.doctor_treats_patient(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.can_chat_appointment(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.patient_sees_doctor(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.appointment_doctor_patient_match(uuid, uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.appointment_immutable_fields_match(uuid, uuid, uuid, timestamptz, text, text, text) TO authenticated, service_role;

-- update function bodies that call the moved helpers by name
CREATE OR REPLACE FUNCTION public.protect_doctor_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT private.has_role(auth.uid(), 'admin') THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.protect_hospital_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT private.has_role(auth.uid(), 'admin') THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.guard_hospital_insert_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    NEW.status := 'pending';
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.guard_doctor_self_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    IF NEW.mci_verified IS DISTINCT FROM OLD.mci_verified THEN
      NEW.mci_verified := OLD.mci_verified;
    END IF;
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.guard_doctor_insert_mci()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT private.has_role(auth.uid(), 'admin') THEN
    NEW.mci_verified := false;
  END IF;
  RETURN NEW;
END; $function$;