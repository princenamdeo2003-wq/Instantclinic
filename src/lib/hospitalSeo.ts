// Title, description, canonical and Hospital/MedicalClinic schema for a
// hospital profile, shared by the profile page and build-time static HTML.
// Real saved fields only; empty fields are omitted, never guessed.
// No "@/..." imports (prerender.plugin.ts imports this at build time).
import { SITE, BRAND } from "./seoLanding";

export const hospitalPath = (id: string) => `/h/${id}`;

export const hospitalSeo = (h: any, doctors: any[] = []) => {
  const kindLabel = h.kind === "clinic" ? "Clinic" : "Hospital";
  const specialties = Array.from(
    new Set(doctors.map((d) => d.specialty).filter(Boolean)),
  ) as string[];
  const baseTitle = `${h.name}${h.city ? ` in ${h.city}` : ""} — Doctors & Appointments | ${BRAND}`;
  const title = baseTitle.length <= 70 ? baseTitle : `${h.name}${h.city ? `, ${h.city}` : ""} | ${BRAND}`;
  const fallback = `${h.name} is a ${kindLabel.toLowerCase()}${h.city ? ` in ${h.city}` : ""} listed on ${BRAND}. See its doctors${specialties.length ? ` (${specialties.slice(0, 3).join(", ")})` : ""} and book an online or in-clinic appointment.`;
  const rawDesc = (h.description && String(h.description).trim().length >= 60)
    ? String(h.description).trim().replace(/\s+/g, " ")
    : fallback;
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trimEnd()}…` : rawDesc;
  const canonical = `${SITE}${hospitalPath(h.id)}`;

  const schema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": h.kind === "clinic" ? "MedicalClinic" : "Hospital",
    "@id": `${canonical}#hospital`,
    name: h.name,
    url: canonical,
    description: h.description || undefined,
    logo: h.logo_url || undefined,
    image: h.logo_url || undefined,
    telephone: h.phone || undefined,
    email: h.email || undefined,
    sameAs: [h.instagram_url, h.facebook_url, h.youtube_url, h.website].filter(Boolean),
    medicalSpecialty: specialties.length ? specialties : undefined,
    memberOf: { "@id": `${SITE}/#organization` },
    parentOrganization: { "@id": `${SITE}/#organization` },
  };
  if (!schema.sameAs.length) delete schema.sameAs;
  if (h.address || h.city) {
    schema.address = {
      "@type": "PostalAddress",
      streetAddress: h.address || undefined,
      addressLocality: h.city || undefined,
      addressCountry: "IN",
    };
  }
  return { title, description, canonical, schema, specialties, kindLabel };
};
