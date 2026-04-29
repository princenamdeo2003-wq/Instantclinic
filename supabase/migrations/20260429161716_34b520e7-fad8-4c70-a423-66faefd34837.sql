DROP VIEW IF EXISTS public.public_doctor_directory;

CREATE VIEW public.public_doctor_directory
WITH (security_invoker = on) AS
SELECT
  d.id,
  d.specialty,
  d.address,
  d.photo_url,
  d.consultation_fee,
  d.qualifications,
  d.bio,
  d.registration_no,
  d.upi_id,
  d.payment_qr_url,
  d.slot_minutes,
  p.full_name
FROM public.doctors d
LEFT JOIN public.profiles p ON p.user_id = d.user_id
WHERE d.status = 'approved';

GRANT SELECT ON public.public_doctor_directory TO anon, authenticated;