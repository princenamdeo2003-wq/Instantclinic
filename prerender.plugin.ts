// Build-time static HTML for the highest-value public pages, so the first
// response already carries the title, description, canonical link, H1, intro
// and structured data. The app replaces the static body when it starts.
// Doctor data comes from the public doctor list at build time; when it cannot
// be read, pages are written with their copy only and no doctor is made up.
import fs from "node:fs";
import path from "node:path";
import { loadEnv, type Plugin, type ResolvedConfig } from "vite";
import {
  SITE, PAGE_META, BHOPAL_LANDING, ENDOCRINOLOGY_LANDING, type LandingPage,
  founderFirst, faqSchema, breadcrumbListSchema, slugifyFilter,
} from "./src/lib/seoLanding";
import { drName } from "./src/lib/doctorName";
import { doctorPath } from "./src/lib/doctorSlug";
import { doctorSeo } from "./src/lib/doctorSeo";
import { extractPracticeCity } from "./src/lib/practiceCities";

/** Publishing rejects builds over 50,000 files; stay far below it. */
const MAX_PRERENDER_PAGES = Number(process.env.MAX_PRERENDER_PAGES ?? 300);

type Doc = Record<string, any>;
type Page = { path: string; title: string; description: string; jsonLd: object[]; body: string; headExtra?: string };

const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const crumbs = (items: { name: string; path?: string }[]) =>
  `<nav aria-label="Breadcrumb" class="text-sm text-muted-foreground mb-4">${items
    .map((it) => (it.path ? `<a href="${it.path}">${esc(it.name)}</a>` : `<span>${esc(it.name)}</span>`))
    .join(" / ")}</nav>`;

const doctorList = (docs: Doc[]) =>
  docs.length
    ? `<ul class="mt-8 space-y-3">${docs
        .map((d) => {
          const facts = [d.specialty, d.qualifications, d.address, d.consultation_fee ? `₹${Number(d.consultation_fee).toLocaleString("en-IN")}` : ""]
            .filter(Boolean).map(esc).join(" · ");
          return `<li><a href="${doctorPath(d.id, d.full_name)}" class="font-semibold">${esc(drName(d.full_name))}</a>${facts ? ` — ${facts}` : ""}</li>`;
        })
        .join("")}</ul>`
    : "";

const faqHtml = (faqs: { q: string; a: string }[]) =>
  `<section class="mt-14"><h2 class="font-display text-2xl font-semibold mb-4">Frequently asked questions</h2>${faqs
    .map((f) => `<h3 class="font-semibold mt-4">${esc(f.q)}</h3><p class="text-sm text-muted-foreground mt-2">${esc(f.a)}</p>`)
    .join("")}</section>`;

const wrap = (inner: string) => `<main class="container max-w-5xl py-12">${inner}</main>`;

const landingPage = (lp: LandingPage, docs: Doc[] | null): Page => {
  const specialties = Array.from(new Set((docs ?? []).map((d) => d.specialty).filter(Boolean))) as string[];
  const sections = lp.sections
    .map((sec) => {
      const list = sec.items
        ? `<${sec.ordered ? "ol" : "ul"} class="mt-3 pl-5 space-y-1 ${sec.ordered ? "list-decimal" : "list-disc"}">${sec.items.map((i) => `<li>${esc(i)}</li>`).join("")}</${sec.ordered ? "ol" : "ul"}>`
        : "";
      const links = sec.dynamicLinks === "specialties" && specialties.length
        ? `<ul class="mt-3 flex flex-wrap gap-3">${specialties.map((s) => `<li><a href="/doctors/specialty/${slugifyFilter(s)}">${esc(s)} doctors</a></li>`).join("")}</ul>`
        : "";
      return `<section class="mt-10"><h2 class="font-display text-2xl font-semibold mb-3">${esc(sec.heading)}</h2>${sec.body ? `<p>${esc(sec.body)}</p>` : ""}${list}${links}${sec.link ? `<p class="mt-3"><a href="${sec.link.to}">${esc(sec.link.label)}</a></p>` : ""}${sec.note ? `<p class="mt-3 text-sm italic">${esc(sec.note)}</p>` : ""}</section>`;
    })
    .join("");
  const empty = docs && docs.length === 0
    ? `<p class="mt-8">Is page ke liye abhi koi verified doctor listed nahi hai. <a href="/doctors">Baaki doctors dekhiye</a>.</p>`
    : "";
  return {
    path: lp.path,
    title: lp.title,
    description: lp.description,
    jsonLd: [
      breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: lp.crumb, path: lp.path }]),
      faqSchema(lp.faqs),
    ],
    body: wrap(
      `${crumbs([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: lp.crumb }])}<h1 class="font-display text-3xl font-semibold">${esc(lp.h1)}</h1><p class="mt-3 text-muted-foreground">${esc(lp.intro)}</p>${doctorList(docs ?? [])}${empty}${sections}${faqHtml(lp.faqs)}`,
    ),
  };
};

const profilePage = (d: Doc): Page => {
  const seo = doctorSeo(d);
  const p = doctorPath(d.id, d.full_name);
  const fee = d.consultation_fee ? `₹${Number(d.consultation_fee).toLocaleString("en-IN")}` : "";
  const specSlug = d.specialty ? slugifyFilter(d.specialty) : "";
  const trail = [
    { name: "Home", path: "/" },
    { name: "Doctors", path: "/doctors" },
    ...(d.specialty ? [{ name: `${d.specialty} doctors`, path: `/doctors/specialty/${specSlug}` }] : []),
    { name: seo.name, path: p },
  ];
  return {
    path: p,
    title: seo.title,
    description: seo.description,
    jsonLd: [JSON.parse(JSON.stringify(seo.physician)), breadcrumbListSchema(trail)],
    // The React profile hydrates from this copy of the same public-doctors
    // record, so a slow/failed refetch can never replace the prerendered
    // profile with a "Doctor not found" / noindex page for crawlers.
    headExtra: `<script type="application/json" id="doctor-prerender-data">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`,
    body: wrap(
      `${crumbs(trail.map((t, i) => (i === trail.length - 1 ? { name: t.name } : t)))}<h1 class="font-display text-3xl font-semibold">${esc(seo.name)}${d.specialty ? ` — ${esc(d.specialty)}` : ""}</h1><p class="mt-3 text-muted-foreground">${esc(seo.description)}</p><ul class="mt-4 space-y-1">${[
        d.qualifications && `Qualifications: ${d.qualifications}`,
        d.address && `Practice address: ${d.address}`,
        fee && `Consultation fee: ${fee}`,
      ].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${d.bio ? `<p class="mt-4">${esc(d.bio)}</p>` : ""}`,
    ),
  };
};

const simplePage = (meta: { path: string; title: string; description: string }, crumb: string, h1: string, intro: string, extra = ""): Page => ({
  path: meta.path,
  title: meta.title,
  description: meta.description,
  jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: crumb, path: meta.path }])],
  body: wrap(`${crumbs([{ name: "Home", path: "/" }, { name: crumb }])}<h1 class="font-display text-3xl font-semibold">${esc(h1)}</h1><p class="mt-3 text-muted-foreground">${esc(intro)}</p>${extra}`),
});

const fetchDoctors = async (env: Record<string, string>): Promise<Doc[] | null> => {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/functions/v1/public-doctors`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ limit: 500 }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const docs = ((await res.json()) as { doctors?: Doc[] } | null)?.doctors;
    return Array.isArray(docs) ? docs : null;
  } catch {
    return null;
  }
};

/** Swap the homepage head values and static body of the built index.html for one page. */
export const renderPage = (base: string, page: Page): string => {
  const url = `${SITE}${page.path}`;
  const attr = (v: string) => esc(v);
  let html = base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*"/g, `$1${attr(page.title)}"`)
    .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*"/g, `$1${attr(page.description)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    // The homepage's Organization/WebSite data belongs to the homepage only.
    .replace(/\s*<script type="application\/ld\+json" data-seo-jsonld="1">[\s\S]*?<\/script>/g, "");
  const ld = page.jsonLd
    .map((d) => `    <script type="application/ld+json" data-seo-jsonld="1">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`)
    .join("\n");
  html = html.replace("</head>", `${ld}${page.headExtra ? `\n    ${page.headExtra}` : ""}\n  </head>`);
  return html.replace(/<!--static:start-->[\s\S]*?<!--static:end-->/, () => page.body);
};

export const buildPages = (docs: Doc[] | null): Page[] => {
  const bhopal = docs && founderFirst(docs.filter((d) => slugifyFilter(extractPracticeCity(d.address) || "") === "bhopal"));
  const endo = docs && founderFirst(docs.filter((d) => slugifyFilter(d.specialty || "") === "endocrinology"));
  const pages: Page[] = [
    simplePage(PAGE_META.doctors, "Doctors", "Find a doctor near you — verified doctors across India",
      "Browse doctor profiles across India, compare fees and check appointment availability.", doctorList(docs ?? [])),
    simplePage(PAGE_META.onlineConsultation, "Online Consultation",
      "Online doctor consultation in India — browse doctors and available appointment slots",
      "Compare verified doctors, consultation fees and available appointment times in India. Prepare your symptoms and medical records, then consult by video or WhatsApp. Your doctor will advise whether online care is suitable and whether you need a prescription or an in-person visit.",
      `<p class="mt-4"><a href="/doctors">Verified doctors dekhiye</a></p>`),
    simplePage(PAGE_META.forDoctors, "For doctors", "Grow your practice online — free doctor listing in India",
      "InstantClinic gives verified doctors a free, SEO-optimised profile, online and in-clinic appointment booking, WhatsApp video consultations, PDF prescriptions and a real-time token queue — with no monthly subscription."),
    landingPage(BHOPAL_LANDING, bhopal),
    landingPage(ENDOCRINOLOGY_LANDING, endo),
    ...(docs ?? []).filter((d) => d.id && d.full_name).map(profilePage),
  ];
  return pages.slice(0, MAX_PRERENDER_PAGES);
};

export const prerenderPlugin = (): Plugin => {
  let config: ResolvedConfig;
  return {
    name: "instantclinic-prerender",
    apply: "build",
    configResolved(c) { config = c; },
    async closeBundle() {
      const outDir = path.resolve(config.root, config.build.outDir);
      const indexFile = path.join(outDir, "index.html");
      if (!fs.existsSync(indexFile)) return;
      const base = fs.readFileSync(indexFile, "utf8");
      const docs = await fetchDoctors(loadEnv(config.mode, config.root, "VITE_"));
      if (!docs) config.logger.warn("[prerender] doctor list unavailable — pages written without doctor entries");
      const pages = buildPages(docs);
      for (const page of pages) {
        const dir = path.join(outDir, ...page.path.split("/").filter(Boolean));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), renderPage(base, page));
      }
      config.logger.info(`[prerender] wrote ${pages.length} static pages`);
    },
  };
};
