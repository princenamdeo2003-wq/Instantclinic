DROP POLICY IF EXISTS r_self_insert ON public.user_roles;
CREATE POLICY r_self_insert ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND role IN ('patient'::app_role, 'doctor'::app_role));