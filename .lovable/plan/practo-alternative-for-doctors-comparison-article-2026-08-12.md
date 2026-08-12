# "Practo alternative for doctors" comparison article

Goal: attract doctors searching for a platform to list on, and send them to the doctor registration flow.

## Target search intent

Doctors and clinics in India comparing listing platforms. Primary query family: "practo alternative", "practo for doctors", "free doctor listing India", "appointment booking software for clinics India". Realistic path — these are commercial-comparison queries with far less competition than patient-side terms like "online doctor consultation" (33,100/mo, KD 43), where a brand-new site cannot compete.

## What gets published

One long-form post in the existing blog system (`blog_posts` table, admin Blog manager), not a new page type.

- Slug: `practo-alternative-for-doctors-india`
- Title: `Practo Alternative for Doctors in India: Free Listing & Booking`
- Category: `For Doctors` (new category value, no schema change needed)
- Focus keyword: `practo alternative for doctors`

Sections:
1. Who this is for — doctors and small clinics deciding where to list.
2. What a listing platform must do — profile, appointment booking, offline queue, patient messaging, prescriptions, payments.
3. Comparison table — Instant Clinic vs the general paid-listing model. Only verifiable, non-defamatory claims: Instant Clinic's own features and pricing stated as fact; competitor column describes the general category ("typical paid listing platforms") rather than asserting specific unverified Practo terms, with links to any competitor page we cite.
4. How Instant Clinic works for doctors — register, admin verification (MCI/registration number), set weekly hours and slot length, online + clinic visits, live token queue, WhatsApp video consult, PDF prescriptions, payment QR.
5. Hospitals and clinics — bulk-add doctors for admin approval, manage their hours and appointments.
6. FAQs (stored in the post's `faqs` field so FAQPage schema renders): Is listing free? How long does verification take? Do I need a smartphone app? Can I take offline appointments? Who owns my patient data?
7. Closing CTA linking to the doctor registration flow.

## SEO details

- `meta_title` under 60 chars, `meta_description` under 155 chars, both keyword-led.
- Single H1 = post title; H2s mirror the sections above.
- Existing `BlogPost.tsx` already emits Article + FAQPage JSON-LD and canonical, so no new schema code is needed.
- Internal links: from the post to the doctor registration entry point and to `/doctors`; add a link to the post from the blog index (automatic) and from the footer's blog area (already present).
- Add the post URL to `public/sitemap.xml`.

## Facts needed from you before writing

The article must not invent commercial terms. Please confirm:

1. Is listing on Instant Clinic free for doctors, and is there any commission or fee on consultations?
2. What does admin verification check, and roughly how long does it take?
3. Which city/region should the article name for local relevance (Udyam registration suggests Madhya Pradesh)?

If you'd rather not decide now, I can write it with the free-listing/no-commission framing left generic and you can tighten the numbers after review.

## Out of scope for this step

The `/for-doctors` landing page and profile-page recruitment CTAs stay as saved opportunities; the article will link to the registration flow directly until that page exists.
