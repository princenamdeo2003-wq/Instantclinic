// Shared SEO constants and builders for InstantClinic pages.
// Use alongside applySeo() from "@/lib/seo".

export const SITE_URL = "https://www.instantclinic.online";
import { ENTITY_FACTS, founderSchema } from "./geoContent";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export const createDoctorSeo = ({
  name,
  specialty,
  city,
  description,
  image,
  id,
}: {
  name: string;
  specialty: string;
  city: string;
  description?: string;
  image?: string;
  id?: string;
}) => ({
  title: `${name} | ${specialty} in ${city} | InstantClinic`,
  description:
    description ||
    `Consult ${name}, experienced ${specialty} doctor in ${city} through InstantClinic. Book a video consultation or in-clinic visit online.`,
  canonical: id
    ? `${SITE_URL}/d/${id}`
    : `${SITE_URL}/doctors/${slugify(name)}`,
  image: image || `${SITE_URL}/og-image.jpg`,
  keywords: [
    `${specialty} in ${city}`,
    `${name} ${specialty}`,
    `online ${specialty} consultation`,
    `book ${specialty} appointment ${city}`,
    "InstantClinic",
  ],
});

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "InstantClinic",
  alternateName: ["Instant Clinic", "InstantClinic India"],
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/logo.jpeg`,
    width: 1221,
    height: 1371,
    caption: "InstantClinic logo",
  },
  image: `${SITE_URL}/logo.jpeg`,
  areaServed: { "@type": "Country", name: "India" },
  priceRange: "₹₹",
  identifier: {
    "@type": "PropertyValue",
    name: "MSME Udyam Registration Number",
    value: "UDYAM-MP-40-0034929",
  },
  description:
    "Online doctor consultation platform in India. Browse doctor profiles, compare fees and book online or in-clinic appointments based on doctor availability.",
  medicalSpecialty: [
    "GeneralPractice",
    "Pediatric",
    "Dermatologic",
    "Cardiovascular",
    "Gynecologic",
    "Psychiatric",
  ],
  email: "instantclinic@instantclinic.online",
  telephone: "+917067837309",
  founder: founderSchema,
  knowsAbout: ["Online doctor consultation", "Telemedicine in India", "Endocrinology", "Diabetes care", "Thyroid care", "Doctor discovery", "Diagnostic labs"],
  knowsLanguage: ["hi", "en"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: "instantclinic@instantclinic.online",
    availableLanguage: ["English", "Hindi"],
    areaServed: "IN",
  },

  sameAs: [ENTITY_FACTS.instagram],
  availableService: [
    {
      "@type": "MedicalProcedure",
      name: "Online Video Doctor Consultation",
      procedureType: "https://schema.org/TherapeuticProcedure",
    },
    {
      "@type": "MedicalProcedure",
      name: "Digital Prescription",
      procedureType: "https://schema.org/TherapeuticProcedure",
    },
    {
      "@type": "MedicalProcedure",
      name: "Chat with Doctor",
      procedureType: "https://schema.org/TherapeuticProcedure",
    },
  ],
};

export const medicalWebPageSchema = ({
  name,
  url,
  description,
  about,
  lastReviewed,
  reviewedBy,
}: {
  name: string;
  url: string;
  description?: string;
  about?: string;
  lastReviewed?: string;
  reviewedBy?: { name: string; credentials?: string };
}) => ({
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "@id": url,
  name,
  url,
  ...(description ? { description } : {}),
  inLanguage: "en-IN",
  isPartOf: websiteSchema,
  mainEntityOfPage: { "@type": "WebPage", "@id": url },
  ...(about ? { about: { "@type": "MedicalCondition", name: about } } : {}),
  ...(lastReviewed ? { lastReviewed } : {}),
  ...(reviewedBy
    ? {
        reviewedBy: {
          "@type": "Physician",
          name: reviewedBy.name,
          ...(reviewedBy.credentials ? { hasCredential: reviewedBy.credentials } : {}),
        },
      }
    : {}),
  audience: { "@type": "MedicalAudience", audienceType: "Patient" },
});

export const ALL_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const medicalClinicSchema = ({
  name,
  url,
  image,
  telephone,
  email,
  address,
  city,
  region,
  postalCode,
  geo,
  hasMap,
  openingHours,
  alwaysOpen,
  priceRange,
}: {
  name: string;
  url: string;
  image?: string;
  telephone?: string;
  email?: string;
  address?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  geo?: { lat: number; lng: number };
  hasMap?: string;
  openingHours?: string;
  alwaysOpen?: boolean;
  priceRange?: string;
}) => ({
  "@context": "https://schema.org",
  "@type": ["MedicalClinic", "LocalBusiness"],
  "@id": `${url}#clinic`,
  name,
  url,
  ...(image ? { image } : {}),
  ...(telephone ? { telephone } : {}),
  ...(email ? { email } : {}),
  ...(priceRange ? { priceRange } : {}),
  ...(hasMap ? { hasMap } : {}),
  ...(alwaysOpen
    ? {
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ALL_WEEK.map((d) => `https://schema.org/${d}`),
            opens: "00:00",
            closes: "23:59",
          },
        ],
      }
    : openingHours
    ? { openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", description: openingHours }] }
    : {}),
  ...(address || city
    ? {
        address: {
          "@type": "PostalAddress",
          ...(address ? { streetAddress: address } : {}),
          ...(city ? { addressLocality: city } : {}),
          ...(region ? { addressRegion: region } : {}),
          ...(postalCode ? { postalCode } : {}),
          addressCountry: "IN",
        },
      }
    : {}),
  ...(geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng } } : {}),
  parentOrganization: { "@id": `${SITE_URL}/#organization` },
});


export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "InstantClinic",
  url: SITE_URL,
};

/** Footer / primary navigation exposed to search engines as SiteNavigationElement. */
export const SITE_NAVIGATION: { name: string; path: string }[] = [
  { name: "Home", path: "/" },
  { name: "Services", path: "/#services" },
  { name: "How it works", path: "/#how" },
  { name: "Health awareness", path: "/#awareness" },
  { name: "All doctors", path: "/doctors" },
  { name: "Book offline appointment", path: "/book-offline" },
  { name: "Health blog", path: "/blog" },
  { name: "For doctors", path: "/for-doctors" },
  { name: "About us", path: "/about" },
  { name: "FAQ", path: "/#faq" },
  { name: "Connect AI assistant", path: "/connect" },
  { name: "Privacy policy", path: "/privacy" },
  { name: "Terms and conditions", path: "/terms" },
];

export const siteNavigationSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "InstantClinic site navigation",
  itemListElement: SITE_NAVIGATION.map((item, i) => ({
    "@type": "SiteNavigationElement",
    position: i + 1,
    name: item.name,
    url: `${SITE_URL}${item.path}`,
  })),
};

type Crumb = { name: string; url: string };

export const breadcrumbSchema = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: c.url.startsWith("http") ? c.url : `${SITE_URL}${c.url}`,
  })),
});

export const webPageSchema = ({
  name,
  url,
  description,
}: {
  name: string;
  url: string;
  description?: string;
}) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": url,
  name,
  url,
  ...(description ? { description } : {}),
  isPartOf: websiteSchema,
  mainEntityOfPage: { "@type": "WebPage", "@id": url },
});
