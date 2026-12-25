// Title, description, canonical and DiagnosticLab schema for a laboratory
// profile (hospitals table, kind = "lab"), shared by the profile page and
// build-time static HTML. Real saved fields only; never guessed.
// No "@/" imports (prerender.plugin.ts imports this at build time).
import { SITE, BRAND, slugifyFilter } from "./seoLanding";

export const labSlug = (name: string) => slugifyFilter(name || "lab") || "lab";
export const labPath = (id: string, name?: string) => `/lab/${id}/${labSlug(name || "lab")}`;

export const labSeo = (h: any) => {
  const baseTitle = `${h.name}${h.city ? ` in ${h.city}` : ""} — Diagnostic Lab & Tests | ${BRAND}`;
  const title = baseTitle.length <= 70 ? baseTitle : `${h.name}${h.city ? `, ${h.city}` : ""} | ${BRAND}`;
  const fallback = `${h.name} is a diagnostic laboratory${h.city ? ` in ${h.city}` : ""} listed on ${BRAND}. See its address and contact details, and find doctors with registration details on their profiles for your reports.`;
  const rawDesc = (h.description && String(h.description).trim().length >= 60)
    ? String(h.description).trim().replace(/\s+/g, " ")
    : fallback;
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trimEnd()}…` : rawDesc;
  const canonical = `${SITE}${labPath(h.id, h.name)}`;

  const schema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "DiagnosticLab",
    "@id": `${canonical}#lab`,
    name: h.name,
    url: canonical,
    description: h.description || undefined,
    logo: h.logo_url || undefined,
    image: h.logo_url || undefined,
    telephone: h.phone || undefined,
    email: h.email || undefined,
    sameAs: [h.instagram_url, h.facebook_url, h.youtube_url, h.website].filter(Boolean),
    memberOf: { "@type": "Organization", name: BRAND, url: SITE },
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
  return { title, description, canonical, schema };
};

/** Existing laboratories registered as doctor records (name/specialty says
 * laboratory). They belong in the Labs section too, without inventing data. */
export const isLabDoctor = (d: any) =>
  /laborator|diagnostic lab|pathology lab/i.test(`${d?.full_name || ""} ${d?.specialty || ""}`);

const ADDRESS_CITIES = ["Delhi", "Mumbai", "Bhopal", "Indore", "Pune", "Jaipur", "Lucknow", "Patna", "Kolkata", "Chennai", "Bengaluru", "Hyderabad", "Ahmedabad", "Satna", "Jabalpur", "Gwalior", "Bhubaneswar"];
export const doctorToLab = (d: any) => ({
  id: d.id,
  name: d.full_name,
  kind: "lab",
  description: d.bio || (d.specialty ? `${d.full_name} — ${d.specialty}.` : null),
  city: ADDRESS_CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(d.address || "")) || null,
  address: d.address || null,
  website: null,
  logo_url: d.photo_url || null,
  instagram_url: d.instagram_url || null,
  facebook_url: d.facebook_url || null,
  youtube_url: d.youtube_url || null,
  updated_at: d.updated_at || null,
});
