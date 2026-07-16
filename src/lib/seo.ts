// Lightweight SEO helpers — set/replace head tags from any page.

type MetaInput = {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string; // e.g. "image/jpeg"
  type?: string; // og:type
  keywords?: string[];
  robots?: string;
  jsonLd?: Record<string, any> | Record<string, any>[];
  siteName?: string;
  locale?: string;
  twitterSite?: string;
  extraMeta?: Record<string, string>; // name→content
  extraProperty?: Record<string, string>; // property→content (og:/article:)
};


const setTag = (selector: string, create: () => HTMLElement, apply: (el: HTMLElement) => void) => {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  apply(el);
};

const setMeta = (name: string, content: string, attr: "name" | "property" = "name") => {
  setTag(`meta[${attr}="${name}"]`, () => {
    const m = document.createElement("meta");
    m.setAttribute(attr, name);
    return m;
  }, (el) => el.setAttribute("content", content));
};

export const applySeo = ({
  title,
  description,
  canonical,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  imageType,
  type = "website",
  keywords,
  robots,
  jsonLd,
  siteName = "Instant Clinic",
  locale = "en_IN",
  twitterSite,
  extraMeta,
  extraProperty,
}: MetaInput) => {
  if (keywords?.length) {
    const kw = Array.from(new Set(keywords.filter(Boolean))).join(", ");
    setMeta("keywords", kw);
    setMeta("news_keywords", kw);
  }
  setMeta("robots", robots ?? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
  setMeta("googlebot", robots ?? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
  if (title) {
    document.title = title;
    setMeta("og:title", title, "property");
    setMeta("twitter:title", title);
    setMeta("DC.title", title);
  }
  if (description) {
    setMeta("description", description);
    setMeta("og:description", description, "property");
    setMeta("twitter:description", description);
    setMeta("DC.description", description);
  }
  setMeta("twitter:card", "summary_large_image");
  if (image) {
    const alt = imageAlt || title || siteName;
    setMeta("og:image", image, "property");
    setMeta("og:image:secure_url", image, "property");
    setMeta("og:image:alt", alt, "property");
    if (imageType) setMeta("og:image:type", imageType, "property");
    if (imageWidth) setMeta("og:image:width", String(imageWidth), "property");
    if (imageHeight) setMeta("og:image:height", String(imageHeight), "property");
    setMeta("twitter:image", image);
    setMeta("twitter:image:alt", alt);
  }
  setMeta("og:type", type, "property");
  setMeta("og:site_name", siteName, "property");
  setMeta("og:locale", locale, "property");
  if (twitterSite) setMeta("twitter:site", twitterSite);

  const url = canonical ?? window.location.href;
  setTag('link[rel="canonical"]', () => {
    const l = document.createElement("link");
    l.setAttribute("rel", "canonical");
    return l;
  }, (el) => el.setAttribute("href", url));
  setMeta("og:url", url, "property");
  setMeta("twitter:url", url);

  if (extraMeta) {
    for (const [k, v] of Object.entries(extraMeta)) if (v) setMeta(k, v);
  }
  if (extraProperty) {
    for (const [k, v] of Object.entries(extraProperty)) if (v) setMeta(k, v, "property");
  }

  // JSON-LD
  document.head.querySelectorAll('script[data-seo-jsonld="1"]').forEach((s) => s.remove());
  if (jsonLd) {
    const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    items.forEach((data) => {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.dataset.seoJsonld = "1";
      s.text = JSON.stringify(data);
      document.head.appendChild(s);
    });
  }
};

