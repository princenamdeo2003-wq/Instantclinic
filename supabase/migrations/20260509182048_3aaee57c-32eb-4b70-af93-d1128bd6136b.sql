CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.notify_indexnow_doctor_approved()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  doctor_url TEXT;
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
    doctor_url := 'https://instantclinic.online/d/' || NEW.id::text;
    PERFORM net.http_post(
      url := 'https://vrvcngcuxocxtsrckmth.supabase.co/functions/v1/indexnow-ping',
      headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('urls', jsonb_build_array(doctor_url))
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_indexnow_doctor_approved ON public.doctors;
CREATE TRIGGER trg_indexnow_doctor_approved
AFTER INSERT OR UPDATE OF status ON public.doctors
FOR EACH ROW
EXECUTE FUNCTION public.notify_indexnow_doctor_approved();