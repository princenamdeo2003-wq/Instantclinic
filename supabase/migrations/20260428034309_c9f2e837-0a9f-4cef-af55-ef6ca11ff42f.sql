-- Slot length on doctors
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS slot_minutes integer NOT NULL DEFAULT 30;

ALTER TABLE public.doctors
  ADD CONSTRAINT doctors_slot_minutes_check CHECK (slot_minutes IN (15, 20, 30, 45, 60));

-- Weekly recurring hours
CREATE TABLE IF NOT EXISTS public.doctor_weekly_hours (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  doctor_id uuid NOT NULL,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);
CREATE INDEX IF NOT EXISTS idx_dwh_doctor ON public.doctor_weekly_hours(doctor_id);

ALTER TABLE public.doctor_weekly_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY dwh_select ON public.doctor_weekly_hours
  FOR SELECT TO authenticated USING (true);

CREATE POLICY dwh_owner_insert ON public.doctor_weekly_hours
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_weekly_hours.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dwh_owner_update ON public.doctor_weekly_hours
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_weekly_hours.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dwh_owner_delete ON public.doctor_weekly_hours
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_weekly_hours.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY dwh_admin_all ON public.doctor_weekly_hours
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_dwh_updated_at
  BEFORE UPDATE ON public.doctor_weekly_hours
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Per-date overrides (block off days, or add extra hours)
CREATE TABLE IF NOT EXISTS public.doctor_date_overrides (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  doctor_id uuid NOT NULL,
  override_date date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('open', 'closed')),
  start_time time,
  end_time time,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (kind = 'closed' AND (start_time IS NULL OR end_time IS NULL OR end_time > start_time))
    OR (kind = 'open' AND start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
  )
);
CREATE INDEX IF NOT EXISTS idx_ddo_doctor_date ON public.doctor_date_overrides(doctor_id, override_date);

ALTER TABLE public.doctor_date_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY ddo_select ON public.doctor_date_overrides
  FOR SELECT TO authenticated USING (true);

CREATE POLICY ddo_owner_insert ON public.doctor_date_overrides
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_date_overrides.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY ddo_owner_update ON public.doctor_date_overrides
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_date_overrides.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY ddo_owner_delete ON public.doctor_date_overrides
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_date_overrides.doctor_id AND d.user_id = auth.uid()));

CREATE POLICY ddo_admin_all ON public.doctor_date_overrides
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_ddo_updated_at
  BEFORE UPDATE ON public.doctor_date_overrides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();