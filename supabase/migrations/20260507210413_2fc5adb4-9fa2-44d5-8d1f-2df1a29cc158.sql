CREATE OR REPLACE FUNCTION public.notify_appointment_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  patient_user UUID;
  doctor_user UUID;
  doc_name TEXT;
  pat_name TEXT;
  pat_phone TEXT;
  pat patients%ROWTYPE;
  age_years INT;
  pat_summary TEXT;
  rec_summary TEXT;
  rec_count INT;
  patient_body TEXT;
  doctor_body TEXT;
  wa_digits TEXT;
BEGIN
  IF (TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed') THEN
    SELECT p.user_id INTO patient_user FROM public.patients p WHERE p.id = NEW.patient_id;
    SELECT * INTO pat FROM public.patients WHERE id = NEW.patient_id;
    SELECT pr.full_name, pr.phone INTO pat_name, pat_phone FROM public.profiles pr WHERE pr.user_id = patient_user;

    SELECT d.user_id, pr.full_name INTO doctor_user, doc_name
    FROM public.doctors d
    JOIN public.profiles pr ON pr.user_id = d.user_id
    WHERE d.id = NEW.doctor_id;

    patient_body := 'Dr. ' || COALESCE(doc_name, 'your doctor')
      || ' confirmed your appointment on '
      || to_char(NEW.scheduled_at, 'Mon DD, YYYY HH24:MI');
    IF NEW.meeting_link IS NOT NULL AND length(trim(NEW.meeting_link)) > 0 THEN
      patient_body := patient_body || E'\nJoin the video call: ' || NEW.meeting_link;
    END IF;

    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (
      patient_user,
      'Appointment confirmed',
      patient_body,
      COALESCE(NEW.meeting_link, '/patient')
    );

    IF doctor_user IS NOT NULL THEN
      IF pat.date_of_birth IS NOT NULL THEN
        age_years := EXTRACT(YEAR FROM age(pat.date_of_birth))::INT;
      END IF;

      pat_summary := 'Patient: ' || COALESCE(pat_name, 'Unknown');
      IF age_years IS NOT NULL THEN
        pat_summary := pat_summary || ' · ' || age_years || 'y';
      END IF;
      IF pat.gender IS NOT NULL THEN
        pat_summary := pat_summary || ' · ' || pat.gender;
      END IF;
      IF pat.blood_group IS NOT NULL THEN
        pat_summary := pat_summary || ' · Blood ' || pat.blood_group;
      END IF;
      IF pat_phone IS NOT NULL AND length(trim(pat_phone)) > 0 THEN
        wa_digits := regexp_replace(pat_phone, '[^0-9]', '', 'g');
        pat_summary := pat_summary || E'\nPhone: ' || pat_phone;
        IF length(wa_digits) > 0 THEN
          pat_summary := pat_summary || E'\nWhatsApp: https://wa.me/' || wa_digits;
        END IF;
      END IF;
      IF pat.allergies IS NOT NULL AND length(trim(pat.allergies)) > 0 THEN
        pat_summary := pat_summary || E'\nAllergies: ' || pat.allergies;
      END IF;
      IF pat.chronic_conditions IS NOT NULL AND length(trim(pat.chronic_conditions)) > 0 THEN
        pat_summary := pat_summary || E'\nChronic: ' || pat.chronic_conditions;
      END IF;
      IF pat.current_medications IS NOT NULL AND length(trim(pat.current_medications)) > 0 THEN
        pat_summary := pat_summary || E'\nMedications: ' || pat.current_medications;
      END IF;

      SELECT COUNT(*) INTO rec_count FROM public.patient_documents WHERE patient_id = NEW.patient_id;
      IF rec_count > 0 THEN
        SELECT string_agg('• ' || COALESCE(label, kind::text) || ' (' || kind::text || ')', E'\n')
        INTO rec_summary
        FROM (
          SELECT label, kind
          FROM public.patient_documents
          WHERE patient_id = NEW.patient_id
          ORDER BY created_at DESC
          LIMIT 10
        ) recs;
        rec_summary := E'\nRecords (' || rec_count || '):\n' || rec_summary;
      ELSE
        rec_summary := E'\nNo medical records uploaded.';
      END IF;

      doctor_body := 'Appointment on ' || to_char(NEW.scheduled_at, 'Mon DD, YYYY HH24:MI') || E'\n'
                     || pat_summary || E'\n' || COALESCE(rec_summary, '');

      INSERT INTO public.notifications (user_id, title, body, link)
      VALUES (
        doctor_user,
        'Appointment confirmed — patient details',
        doctor_body,
        '/doctor'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;