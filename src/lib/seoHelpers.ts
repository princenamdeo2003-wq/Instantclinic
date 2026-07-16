// Shared SEO constants and builders for Instant Clinic pages.
// Use alongside applySeo() from "@/lib/seo".

export const SITE_URL = "https://www.instantclinic.online";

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
  title: `${name} | ${specialty} in ${city} | Instant Clinic`,
  description:
    description ||
    `Consult ${name}, experienced ${specialty} doctor in ${city} through Instant Clinic. Book a video consultation or in-clinic visit online.`,
  canonical: id
    ? `${SITE_URL}/d/${id}`
    : `${SITE_URL}/doctors/${slugify(name)}`,
  image: image || `${SITE_URL}/og-image.jpg`,
  keywords: [
    `${specialty} in ${city}`,
    `${name} ${specialty}`,
    `online ${specialty} consultation`,
    `book ${specialty} appointment ${city}`,
    "Instant Clinic",
  ],
});

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "MedicalOrganization",
  name: "Instant Clinic",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/logo.jpeg`,
    width: 1221,
    height: 1371,
    caption: "Instant Clinic logo",
  },
  image: `${SITE_URL}/logo.jpeg`,
  areaServed: "India",
  description:
    "Online doctor consultation platform in India — connect with verified doctors via video, chat or in-clinic visit, 24/7.",
};

export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Instant Clinic",
  url: SITE_URL,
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
