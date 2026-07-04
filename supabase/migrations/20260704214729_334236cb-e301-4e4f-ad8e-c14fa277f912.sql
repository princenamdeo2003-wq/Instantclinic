
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS token_number INTEGER;

CREATE INDEX IF NOT EXISTS idx_appointments_doctor_scheduled
  ON public.appointments (doctor_id, scheduled_at)
  WHERE visit_type = 'clinic';

ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS current_serving_token INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS queue_date DATE;

CREATE OR REPLACE FUNCTION public.assign_clinic_token()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_tok INTEGER;
  visit_date DATE;
BEGIN
  IF NEW.visit_type = 'clinic'
     AND NEW.status = 'confirmed'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'confirmed')
     AND NEW.token_number IS NULL THEN
    visit_date := (NEW.scheduled_at AT TIME ZONE 'Asia/Kolkata')::date;
    SELECT COALESCE(MAX(token_number), 0) + 1
      INTO next_tok
      FROM public.appointments
      WHERE doctor_id = NEW.doctor_id
        AND visit_type = 'clinic'
        AND (scheduled_at AT TIME ZONE 'Asia/Kolkata')::date = visit_date;
    NEW.token_number := next_tok;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_clinic_token ON public.appointments;
CREATE TRIGGER trg_assign_clinic_token
  BEFORE INSERT OR UPDATE OF status ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.assign_clinic_token();

CREATE OR REPLACE FUNCTION public.call_next_token(_target_date DATE DEFAULT NULL)
RETURNS TABLE(current_serving INTEGER, queue_day DATE)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  doc RECORD;
  today_ist DATE;
  max_tok INTEGER;
  next_tok INTEGER;
BEGIN
  today_ist := COALESCE(_target_date, (now() AT TIME ZONE 'Asia/Kolkata')::date);
  SELECT * INTO doc FROM public.doctors WHERE user_id = auth.uid();
  IF doc IS NULL THEN RAISE EXCEPTION 'Not a doctor'; END IF;

  SELECT COALESCE(MAX(token_number), 0) INTO max_tok
    FROM public.appointments
    WHERE doctor_id = doc.id
      AND visit_type = 'clinic'
      AND status = 'confirmed'
      AND (scheduled_at AT TIME ZONE 'Asia/Kolkata')::date = today_ist;

  IF doc.queue_date IS DISTINCT FROM today_ist THEN
    next_tok := LEAST(1, max_tok);
  ELSE
    next_tok := LEAST(doc.current_serving_token + 1, max_tok);
  END IF;

  UPDATE public.doctors
    SET current_serving_token = next_tok,
        queue_date = today_ist
    WHERE id = doc.id;

  RETURN QUERY SELECT next_tok, today_ist;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_token_queue()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.doctors
    SET current_serving_token = 0,
        queue_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
    WHERE user_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.call_next_token(DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_token_queue() TO authenticated;

ALTER TABLE public.appointments REPLICA IDENTITY FULL;
ALTER TABLE public.doctors REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='appointments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='doctors') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.doctors;
  END IF;
END $$;
