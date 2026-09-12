create extension if not exists pg_net;

create or replace function public.send_welcome_email_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  svc_key text;
begin
  if new.email is null then
    return new;
  end if;

  select decrypted_secret into svc_key
  from vault.decrypted_secrets
  where name = 'email_queue_service_role_key';

  if svc_key is null then
    return new;
  end if;

  perform net.http_post(
    url := 'https://vrvcngcuxocxtsrckmth.supabase.co/functions/v1/send-transactional-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || svc_key
    ),
    body := jsonb_build_object(
      'templateName', 'welcome-signup',
      'recipientEmail', new.email,
      'idempotencyKey', 'welcome-' || new.user_id::text,
      'templateData', jsonb_build_object('name', coalesce(new.full_name, ''))
    )
  );

  return new;
exception when others then
  -- Never block signup because of a welcome-email failure
  return new;
end;
$$;

revoke execute on function public.send_welcome_email_on_signup() from public, anon, authenticated;

drop trigger if exists on_profile_created_send_welcome on public.profiles;
create trigger on_profile_created_send_welcome
  after insert on public.profiles
  for each row
  execute function public.send_welcome_email_on_signup();