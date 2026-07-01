// Lightweight SEO helpers — set/replace head tags from any page.

type MetaInput = {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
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

export const applySeo = ({ title, description, canonical, image, type = "website", keywords, robots, jsonLd }: MetaInput) => {
  if (keywords?.length) {
    setMeta("keywords", Array.from(new Set(keywords.filter(Boolean))).join(", "));
  }
  setMeta("robots", robots ?? "index, follow, max-image-preview:large");
  if (title) {
    document.title = title;
    setMeta("og:title", title, "property");
    setMeta("twitter:title", title);
  }
  if (description) {
    setMeta("description", description);
    setMeta("og:description", description, "property");
    setMeta("twitter:description", description);
  }
  if (image) {
    setMeta("og:image", image, "property");
    setMeta("twitter:image", image);
    setMeta("twitter:card", "summary_large_image");
  }
  setMeta("og:type", type, "property");

  const url = canonical ?? window.location.href;
  setTag('link[rel="canonical"]', () => {
    const l = document.createElement("link");
    l.setAttribute("rel", "canonical");
    return l;
  }, (el) => el.setAttribute("href", url));
  setMeta("og:url", url, "property");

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
