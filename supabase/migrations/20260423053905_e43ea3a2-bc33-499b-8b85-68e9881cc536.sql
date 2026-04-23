DROP POLICY IF EXISTS "n_insert" ON public.notifications;
CREATE POLICY "n_insert_self" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);