revoke all on function public.book_patient_appointment(uuid, timestamptz, text) from public;
revoke all on function public.book_patient_appointment(uuid, timestamptz, text) from anon;
grant execute on function public.book_patient_appointment(uuid, timestamptz, text) to authenticated;