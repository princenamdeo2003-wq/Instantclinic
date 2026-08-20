create or replace function private.doctor_schedule_visible(_doctor uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select exists (
    select 1 from public.doctors d
    where d.id = _doctor
      and (d.status = 'approved' or d.user_id = auth.uid())
  ) or private.has_role(auth.uid(), 'admin'::app_role)
$$;

revoke all on function private.doctor_schedule_visible(uuid) from public;
grant execute on function private.doctor_schedule_visible(uuid) to authenticated, service_role;

drop policy if exists "dwh_select" on public.doctor_weekly_hours;
create policy "dwh_select" on public.doctor_weekly_hours
for select to authenticated
using (private.doctor_schedule_visible(doctor_id));

drop policy if exists "ddo_select" on public.doctor_date_overrides;
create policy "ddo_select" on public.doctor_date_overrides
for select to authenticated
using (private.doctor_schedule_visible(doctor_id));

revoke select (patient_user_id) on public.doctor_reviews from anon, authenticated;