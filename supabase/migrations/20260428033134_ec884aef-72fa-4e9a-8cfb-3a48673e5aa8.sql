create or replace function public.book_patient_appointment(
  _doctor_id uuid,
  _scheduled_at timestamptz,
  _reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  _patient_id uuid;
  _clash record;
  _appointment_id uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to book an appointment'
      using errcode = 'P0001';
  end if;

  if _scheduled_at is null then
    raise exception 'Appointment time is required'
      using errcode = 'P0001';
  end if;

  if _scheduled_at <= now() then
    raise exception 'Appointment time must be in the future'
      using errcode = 'P0001';
  end if;

  select p.id
  into _patient_id
  from public.patients p
  where p.user_id = auth.uid()
  limit 1;

  if _patient_id is null then
    insert into public.patients (user_id)
    values (auth.uid())
    returning id into _patient_id;
  end if;

  perform 1
  from public.doctors d
  where d.id = _doctor_id
    and d.status = 'approved';

  if not found then
    raise exception 'Doctor is not available for booking'
      using errcode = 'P0001';
  end if;

  select a.id, a.scheduled_at, a.status
  into _clash
  from public.appointments a
  where a.doctor_id = _doctor_id
    and a.status in ('pending', 'confirmed')
    and a.scheduled_at between (_scheduled_at - interval '30 minutes') and (_scheduled_at + interval '30 minutes')
  order by abs(extract(epoch from (a.scheduled_at - _scheduled_at))) asc
  limit 1;

  if _clash.id is not null then
    return jsonb_build_object(
      'ok', false,
      'available', false,
      'message', 'That slot is not available',
      'conflict', jsonb_build_object(
        'id', _clash.id,
        'scheduled_at', _clash.scheduled_at,
        'status', _clash.status
      )
    );
  end if;

  insert into public.appointments (patient_id, doctor_id, scheduled_at, reason)
  values (_patient_id, _doctor_id, _scheduled_at, nullif(btrim(_reason), ''))
  returning id into _appointment_id;

  return jsonb_build_object(
    'ok', true,
    'available', true,
    'appointment_id', _appointment_id
  );
end;
$$;

grant execute on function public.book_patient_appointment(uuid, timestamptz, text) to authenticated;