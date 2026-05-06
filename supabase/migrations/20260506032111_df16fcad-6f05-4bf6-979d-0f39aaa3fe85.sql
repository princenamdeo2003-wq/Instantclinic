ALTER TABLE public.appointment_messages REPLICA IDENTITY FULL;
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_messages;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;