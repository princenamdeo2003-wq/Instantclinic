// Title, description, canonical and Physician schema for a doctor profile,
// shared by the profile page and the build-time static HTML. Real saved
// fields only; nothing is filled in when a field is empty. No "@/..." imports.
import { drName } from "./doctorName";
import { doctorPath } from "./doctorSlug";
import { extractPracticeCity } from "./practiceCities";
import { SITE, BRAND } from "./seoLanding";
import { hasValidRegistrationNo, isVerifiedDoctor, scrubBioContacts } from "./doctorVerification";

export const doctorSeo = (doc: any) => {
  const name = drName(doc.full_name);
  const city = extractPracticeCity(doc.address) || "";
  const specForTitle = doc.specialty || "Doctor";
  const baseTitle = `${name} — ${specForTitle} | ${BRAND}`;
  const titleWithCity = `${name} — ${specForTitle}${city ? ` in ${city}` : ""} | ${BRAND}`;
  const title = titleWithCity.length <= 65 ? titleWithCity : baseTitle;
  const verifiedWord = isVerifiedDoctor(doc) ? "verified " : "";
  const rawDesc = `${name}${doc.qualifications ? ` (${doc.qualifications})` : ""} is a ${verifiedWord}${doc.specialty ? `${doc.specialty} doctor` : "doctor"}${city ? ` in ${city}` : ""} on ${BRAND}. See the consultation fee and book an online or in-clinic appointment with ${name}.`;
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trimEnd()}…` : rawDesc;
  const canonical = `${SITE}${doctorPath(doc.id, doc.full_name)}`;

  const physician: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${canonical}#physician`,
    name,
    alternateName: name.replace(/^Dr\.?\s+/i, "") !== name ? name.replace(/^Dr\.?\s+/i, "") : undefined,
    url: canonical,
    image: doc.photo_url || undefined,
    medicalSpecialty: doc.specialty || undefined,
    description: scrubBioContacts(doc.bio) || undefined,
    identifier: hasValidRegistrationNo(doc.registration_no) ? doc.registration_no : undefined,
    sameAs: [doc.instagram_url, doc.facebook_url, doc.youtube_url].filter(Boolean),
    priceRange: doc.consultation_fee ? `₹${doc.consultation_fee}` : undefined,
    memberOf: { "@id": `${SITE}/#organization` },
    worksFor: { "@id": `${SITE}/#organization` },
    isAcceptingNewPatients: true,
    areaServed: { "@type": "Country", name: "India" },
  };
  if (!physician.sameAs.length) delete physician.sameAs;
  if (doc.address) {
    physician.address = {
      "@type": "PostalAddress",
      streetAddress: doc.address,
      addressLocality: city || undefined,
      addressCountry: "IN",
    };
  }
  if (doc.clinic_map_url) physician.hasMap = doc.clinic_map_url;
  if (doc.clinic_visit_hours) physician.openingHours = doc.clinic_visit_hours;

  return { name, city, title, description, canonical, physician };
};
