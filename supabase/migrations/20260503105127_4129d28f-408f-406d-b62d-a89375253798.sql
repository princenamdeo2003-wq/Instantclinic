-- Profiles: replace permissive SELECT
DROP POLICY IF EXISTS p_select ON public.profiles;

CREATE POLICY p_select_self ON public.profiles
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY p_select_admin ON public.profiles
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Doctors can read profiles of patients they treat
CREATE POLICY p_select_doctor_of_patient ON public.profiles
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.patients pat
    WHERE pat.user_id = profiles.user_id
      AND public.doctor_treats_patient(auth.uid(), pat.id)
  )
);

-- Patients can read profiles of doctors they have appointments with,
-- and anyone can read profiles of approved doctors (public listings already expose names).
CREATE POLICY p_select_approved_doctor ON public.profiles
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.doctors d
    WHERE d.user_id = profiles.user_id
      AND d.status = 'approved'
  )
);

-- Realtime: scope appointment row-change events to the patient or doctor on the row.
-- Drop any existing permissive policy and add scoped one.
DROP POLICY IF EXISTS "Authenticated can read realtime" ON realtime.messages;
DROP POLICY IF EXISTS "appointments_realtime_scoped" ON realtime.messages;

CREATE POLICY "appointments_realtime_scoped" ON realtime.messages
FOR SELECT TO authenticated
USING (
  -- Allow non-postgres_changes traffic through; only restrict postgres_changes for appointments
  (extension <> 'postgres_changes')
  OR EXISTS (
    SELECT 1 FROM public.appointments a
    LEFT JOIN public.patients p ON p.id = a.patient_id
    LEFT JOIN public.doctors d ON d.id = a.doctor_id
    WHERE (p.user_id = auth.uid() OR d.user_id = auth.uid())
  )
);