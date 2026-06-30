
-- Auto-generate video call meeting link when appointment is confirmed (if not already set)
CREATE OR REPLACE FUNCTION public.set_meeting_link_on_confirm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  room TEXT;
BEGIN
  IF NEW.status = 'confirmed'
     AND (OLD.status IS DISTINCT FROM 'confirmed')
     AND (NEW.meeting_link IS NULL OR length(trim(NEW.meeting_link)) = 0) THEN
    room := 'instantclinic-' || substr(NEW.id::text, 1, 8) || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    NEW.meeting_link := 'https://www.instantclinic.online/call/' || room;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_meeting_link_on_confirm ON public.appointments;
CREATE TRIGGER trg_set_meeting_link_on_confirm
BEFORE UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.set_meeting_link_on_confirm();

-- Notify both parties when appointment status changes to confirmed
DROP TRIGGER IF EXISTS trg_notify_appointment_change ON public.appointments;
CREATE TRIGGER trg_notify_appointment_change
AFTER UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_change();

-- Notify recipient when a new chat message is sent
DROP TRIGGER IF EXISTS trg_notify_appointment_message ON public.appointment_messages;
CREATE TRIGGER trg_notify_appointment_message
AFTER INSERT ON public.appointment_messages
FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_message();

-- Guard chat message updates to receipts only
DROP TRIGGER IF EXISTS trg_guard_appointment_message_update ON public.appointment_messages;
CREATE TRIGGER trg_guard_appointment_message_update
BEFORE UPDATE ON public.appointment_messages
FOR EACH ROW EXECUTE FUNCTION public.guard_appointment_message_update();

-- Notify patient on new prescription
DROP TRIGGER IF EXISTS trg_notify_new_prescription ON public.prescriptions;
CREATE TRIGGER trg_notify_new_prescription
AFTER INSERT ON public.prescriptions
FOR EACH ROW EXECUTE FUNCTION public.notify_new_prescription();

-- Normalize prescription attachment path
DROP TRIGGER IF EXISTS trg_normalize_prescription_attachment ON public.prescriptions;
CREATE TRIGGER trg_normalize_prescription_attachment
BEFORE INSERT OR UPDATE ON public.prescriptions
FOR EACH ROW EXECUTE FUNCTION public.normalize_prescription_attachment();

-- Doctor profile guards
DROP TRIGGER IF EXISTS trg_guard_doctor_insert_mci ON public.doctors;
CREATE TRIGGER trg_guard_doctor_insert_mci
BEFORE INSERT ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.guard_doctor_insert_mci();

DROP TRIGGER IF EXISTS trg_guard_doctor_self_update ON public.doctors;
CREATE TRIGGER trg_guard_doctor_self_update
BEFORE UPDATE ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.guard_doctor_self_update();

DROP TRIGGER IF EXISTS trg_protect_doctor_status ON public.doctors;
CREATE TRIGGER trg_protect_doctor_status
BEFORE UPDATE ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.protect_doctor_status();

-- IndexNow ping when doctor approved
DROP TRIGGER IF EXISTS trg_notify_indexnow_doctor_approved ON public.doctors;
CREATE TRIGGER trg_notify_indexnow_doctor_approved
AFTER INSERT OR UPDATE ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.notify_indexnow_doctor_approved();

-- New user profile/role bootstrap
DROP TRIGGER IF EXISTS trg_handle_new_user ON auth.users;
CREATE TRIGGER trg_handle_new_user
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at BEFORE UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_doctors_updated_at ON public.doctors;
CREATE TRIGGER trg_doctors_updated_at BEFORE UPDATE ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_patients_updated_at ON public.patients;
CREATE TRIGGER trg_patients_updated_at BEFORE UPDATE ON public.patients
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
