CREATE OR REPLACE FUNCTION public.notify_appointment_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  doctor_user UUID;
  patient_user UUID;
  recipient UUID;
  sender_name TEXT;
  link TEXT;
BEGIN
  SELECT d.user_id, p.user_id INTO doctor_user, patient_user
  FROM public.appointments a
  JOIN public.doctors d ON d.id = a.doctor_id
  JOIN public.patients p ON p.id = a.patient_id
  WHERE a.id = NEW.appointment_id;

  IF NEW.sender_id = doctor_user THEN
    recipient := patient_user;
    link := '/patient?chat=' || NEW.appointment_id::text;
  ELSE
    recipient := doctor_user;
    link := '/doctor?chat=' || NEW.appointment_id::text;
  END IF;

  SELECT full_name INTO sender_name FROM public.profiles WHERE user_id = NEW.sender_id;

  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (recipient, 'New message', COALESCE(sender_name, 'Someone') || ': ' || left(NEW.body, 120), link);

  RETURN NEW;
END;
$function$;