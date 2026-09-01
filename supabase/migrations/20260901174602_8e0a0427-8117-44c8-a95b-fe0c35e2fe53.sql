create or replace function private.doctor_schedule_visible(_doctor uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'private'
as $$
  select exists (
    select 1 from public.doctors d
    where d.id = _doctor and d.user_id = auth.uid()
  )
  or private.has_role(auth.uid(), 'admin'::app_role)
  or exists (
    select 1 from public.appointments a
    join public.patients p on p.id = a.patient_id
    where a.doctor_id = _doctor and p.user_id = auth.uid()
  )
$$;