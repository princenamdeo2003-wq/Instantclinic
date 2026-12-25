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
import { hospitalSeo, hospitalPath } from "./src/lib/hospitalSeo";
import { labSeo, labPath, isLabDoctor, doctorToLab } from "./src/lib/labSeo";
import { COMPETITORS, type Competitor } from "./src/lib/competitors";
import { ENTITY_FACTS, GEO_FAQS, buildLlmsTxt, founderSchema } from "./src/lib/geoContent";

/** Publishing rejects builds over 50,000 files; stay far below it. */
const MAX_PRERENDER_PAGES = Number(process.env.MAX_PRERENDER_PAGES ?? 300);

type Doc = Record<string, any>;
type Page = { path: string; title: string; description: string; jsonLd: object[]; body: string; headExtra?: string; image?: string };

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
    ? `<p class="mt-8">Is page ke liye abhi koi doctor listed nahi hai. <a href="/doctors">Baaki doctors dekhiye</a>.</p>`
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
    image: d.photo_url || undefined,
    // Privacy: never embed the doctor WhatsApp number in public HTML.
    headExtra: `<script type="application/json" id="doctor-prerender-data">${JSON.stringify({ ...d, whatsapp_phone: undefined }).replace(/</g, "\\u003c")}</script>`,
    body: wrap(
      `${crumbs(trail.map((t, i) => (i === trail.length - 1 ? { name: t.name } : t)))}<h1 class="font-display text-3xl font-semibold">${esc(seo.name)}${d.specialty ? ` — ${esc(d.specialty)}` : ""}</h1><p class="mt-3 text-muted-foreground">${esc(seo.description)}</p><ul class="mt-4 space-y-1">${[
        d.qualifications && `Qualifications: ${d.qualifications}`,
        d.address && `Practice address: ${d.address}`,
        fee && `Consultation fee: ${fee}`,
      ].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${d.bio ? `<p class="mt-4">${esc(d.bio)}</p>` : `<p class="mt-4">${esc(seo.name)}${d.qualifications ? ` (${esc(d.qualifications)})` : ""} is a ${d.specialty ? `${esc(d.specialty)} doctor` : "doctor"}${seo.city ? ` in ${esc(seo.city)}` : ""} on InstantClinic. Registration details are shown on this profile; a verified badge appears where registration is checked. Book an online video consultation or an in-clinic visit from this profile.</p>`}<nav class="mt-8 flex flex-wrap gap-3" aria-label="Related doctors">${d.specialty ? `<a href="/doctors/specialty/${specSlug}">More ${esc(d.specialty)} doctors</a>` : ""}${seo.city ? `<a href="/doctors/in/${slugifyFilter(seo.city)}">Doctors in ${esc(seo.city)}</a>` : ""}<a href="/doctors">All doctors</a><a href="/online-consultation">Online consultation</a></nav>`,
    ),
  };
};

const hospitalPage = (h: Doc, docs: Doc[]): Page => {
  const seo = hospitalSeo(h, docs);
  const p = hospitalPath(h.id);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Doctors", path: "/doctors" },
    ...(h.city ? [{ name: `Doctors in ${h.city}`, path: `/doctors/in/${slugifyFilter(h.city)}` }] : []),
    { name: h.name, path: p },
  ];
  const specLinks = seo.specialties.map((sp) =>
    `<li><a href="/doctors/specialty/${slugifyFilter(sp)}">${esc(sp)} doctors</a></li>`).join("");
  return {
    path: p,
    title: seo.title,
    description: seo.description,
    image: h.logo_url || undefined,
    jsonLd: [JSON.parse(JSON.stringify(seo.schema)), breadcrumbListSchema(trail)],
    // React hydrates from this record so a failed refetch never replaces the
    // prerendered hospital page with "Facility not found" / noindex.
    headExtra: `<script type="application/json" id="hospital-prerender-data">${JSON.stringify({ hospital: h, doctors: docs }).replace(/</g, "\\u003c")}</script>`,
    body: wrap(
      `${crumbs(trail.map((t, i) => (i === trail.length - 1 ? { name: t.name } : t)))}<h1 class="font-display text-3xl font-semibold">${esc(h.name)}${h.city ? ` — ${esc(seo.kindLabel)} in ${esc(h.city)}` : ""}</h1><p class="mt-3 text-muted-foreground">${esc(seo.description)}</p>${h.address ? `<p class="mt-4">${esc([h.address, h.city].filter(Boolean).join(", "))}</p>` : ""}${h.description && h.description !== seo.description ? `<p class="mt-4">${esc(h.description)}</p>` : ""}${docs.length ? `<h2 class="font-display text-2xl font-semibold mt-10 mb-3">Doctors at ${esc(h.name)}</h2>${doctorList(docs)}` : ""}${specLinks ? `<h2 class="font-display text-2xl font-semibold mt-10 mb-3">Specialties</h2><ul class="flex flex-wrap gap-3">${specLinks}</ul>` : ""}<nav class="mt-8 flex flex-wrap gap-3" aria-label="Related">${h.city ? `<a href="/doctors/in/${slugifyFilter(h.city)}">Doctors in ${esc(h.city)}</a>` : ""}<a href="/doctors">All doctors</a><a href="/online-consultation">Online consultation</a></nav>`,
    ),
  };
};

const labPage = (h: Doc): Page => {
  const seo = labSeo(h);
  const p = labPath(h.id, h.name);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Labs", path: "/labs" },
    { name: h.name, path: p },
  ];
  return {
    path: p,
    title: seo.title,
    description: seo.description,
    image: h.logo_url || undefined,
    jsonLd: [JSON.parse(JSON.stringify(seo.schema)), breadcrumbListSchema(trail)],
    // React hydrates from this record so a failed refetch never replaces the
    // prerendered lab page with "Lab not found" / noindex.
    headExtra: `<script type="application/json" id="lab-prerender-data">${JSON.stringify(h).replace(/</g, "\\u003c")}</script>`,
    body: wrap(
      `${crumbs(trail.map((x, i) => (i === trail.length - 1 ? { name: x.name } : x)))}<h1 class="font-display text-3xl font-semibold">${esc(h.name)}${h.city ? ` — Diagnostic Lab in ${esc(h.city)}` : ""}</h1><p class="mt-3 text-muted-foreground">${esc(seo.description)}</p>${h.address ? `<p class="mt-4">${esc([h.address, h.city].filter(Boolean).join(", "))}</p>` : ""}${h.description && h.description !== seo.description ? `<p class="mt-4">${esc(h.description)}</p>` : ""}<nav class="mt-8 flex flex-wrap gap-3" aria-label="Related"><a href="/labs">All diagnostic labs</a>${h.city ? `<a href="/doctors/in/${slugifyFilter(h.city)}">Doctors in ${esc(h.city)}</a>` : ""}<a href="/online-consultation">Online consultation</a></nav>`,
    ),
  };
};

const labList = (labs: Doc[]) =>
  labs.length
    ? `<ul class="mt-8 space-y-3">${labs.map((l) => `<li><a href="${labPath(l.id, l.name)}" class="font-semibold">${esc(l.name)}</a>${[l.address, l.city].filter(Boolean).length ? ` — ${esc([l.address, l.city].filter(Boolean).join(", "))}` : ""}</li>`).join("")}</ul>`
    : `<p class="mt-8">Abhi koi laboratory listed nahi hai. Apni lab hai toh <a href="/hospital?kind=lab">free mein register karo</a>.</p>`;

const fetchHospitals = async (env: Record<string, string>): Promise<{ hospitals: { hospital: Doc; doctors: Doc[] }[]; labs: Doc[] }> => {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { hospitals: [], labs: [] };
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  try {
    const res = await fetch(
      `${url}/rest/v1/hospitals?select=id,name,kind,description,city,address,website,logo_url,instagram_url,facebook_url,youtube_url,status,created_at,updated_at&status=eq.approved`,
      { headers, signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) return { hospitals: [], labs: [] };
    const hospitals = (await res.json()) as Doc[];
    if (!Array.isArray(hospitals)) return { hospitals: [], labs: [] };
    // Approved doctors linked to each hospital (public rows only).
    const out: { hospital: Doc; doctors: Doc[] }[] = [];
    for (const h of hospitals.filter((x) => x.kind !== "lab")) {
      let docs: Doc[] = [];
      try {
        const hd = await fetch(
          `${url}/rest/v1/hospital_doctors?select=doctors(id,specialty,qualifications,consultation_fee,address,status,user_id)&hospital_id=eq.${h.id}`,
          { headers, signal: AbortSignal.timeout(10_000) },
        );
        if (hd.ok) {
          const rows = (await hd.json()) as Doc[];
          docs = rows.map((r) => r.doctors).filter((d) => d && d.status === "approved");
          const ids = docs.map((d) => d.user_id).filter(Boolean);
          if (ids.length) {
            const pr = await fetch(
              `${url}/rest/v1/profiles?select=user_id,full_name&user_id=in.(${ids.join(",")})`,
              { headers, signal: AbortSignal.timeout(10_000) },
            );
            if (pr.ok) {
              const names = new Map(((await pr.json()) as Doc[]).map((x) => [x.user_id, x.full_name]));
              docs = docs.map((d) => ({ ...d, full_name: names.get(d.user_id) || "" })).filter((d) => d.full_name);
            }
          }
        }
      } catch { /* hospital page still prerenders without its doctor list */ }
      out.push({ hospital: h, doctors: docs });
    }
    return { hospitals: out, labs: hospitals.filter((x) => x.kind === "lab") };
  } catch {
    return { hospitals: [], labs: [] };
  }
};


const competitorPage = (c: Competitor): Page => {
  const path = c.slug === "practo" ? "/practo-alternative" : `/alternatives/${c.slug}`;
  const title = c.slug === "practo"
    ? "Practo Alternative in India — Online Doctor Consultation | InstantClinic"
    : `${c.name} alternative in India — InstantClinic`;
  const rows = c.differences.map((d) => `<tr><td>${esc(d.label)}</td><td>${esc(d.them)}</td><td>${esc(d.us)}</td></tr>`).join("");
  return {
    path, title,
    description: `Looking for a ${c.name} alternative in India? InstantClinic: doctors with registration details on profiles, Hindi-friendly online consultation, doctor sets own fee, hospitals and labs listed. Honest comparison inside.`,
    jsonLd: [
      breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Comparisons", path: "/alternatives" }, { name: `vs ${c.name}`, path }]),
      faqSchema(c.faqs),
    ],
    body: wrap(`${crumbs([{ name: "Home", path: "/" }, { name: "Comparisons", path: "/alternatives" }, { name: `vs ${c.name}` }])}<h1 class="font-display text-3xl font-semibold">${esc(c.name)} alternative in India: how InstantClinic compares</h1><p class="mt-3 text-muted-foreground">${esc(c.about)}</p><p class="mt-3">InstantClinic is not affiliated with ${esc(c.name)}; all names belong to their respective owners. Doctors with registration details on profiles, Hindi mein baat, doctor apni fee khud set karta hai, hospitals aur diagnostic labs bhi listed hain.</p><h2 class="mt-10 text-2xl font-semibold">Side-by-side comparison</h2><table class="w-full text-sm border mt-4"><thead><tr><th>What matters</th><th>${esc(c.name)}</th><th>InstantClinic</th></tr></thead><tbody>${rows}</tbody></table><p class="mt-6"><a href="/doctors">Doctors dekho</a> · <a href="/online-consultation">Online consultation</a> · <a href="/labs">Diagnostic labs</a></p>${faqHtml(c.faqs)}`),
  };
};

// Every specialty/city with real listed doctors gets a prerendered landing
// listing doctor names as anchor text, so name+specialty+city searches land.
const filterPages = (docs: Doc[]): Page[] => {
  const bySpec = new Map<string, Doc[]>(); const byCity = new Map<string, Doc[]>();
  for (const d of docs) {
    if (d.specialty) bySpec.set(d.specialty, [...(bySpec.get(d.specialty) ?? []), d]);
    const city = extractPracticeCity(d.address);
    if (city) byCity.set(city, [...(byCity.get(city) ?? []), d]);
  }
  const pages: Page[] = [];
  for (const [spec, list] of bySpec) {
    if (slugifyFilter(spec) === "endocrinology") continue; // rich landing exists
    const path = `/doctors/specialty/${slugifyFilter(spec)}`;
    pages.push({ path, title: `${spec} Doctors in India — Book Online Consultation | InstantClinic`,
      description: `${list.length} ${spec} doctor${list.length > 1 ? "s" : ""} on InstantClinic: ${list.slice(0, 3).map((d) => drName(d.full_name)).join(", ")}. Fees dekho, online ya clinic appointment book karo.`,
      jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: `${spec} doctors`, path }])],
      body: wrap(`${crumbs([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: `${spec} doctors` }])}<h1 class="font-display text-3xl font-semibold">${esc(spec)} doctors in India</h1><p class="mt-3 text-muted-foreground">${esc(spec)} doctors — naam, fee, city aur registration details ke saath. Verified badge jahan registration checked hai. Online consultation ya clinic visit book karo.</p>${doctorList(list)}<p class="mt-6"><a href="/doctors">All doctors</a> · <a href="/online-consultation">Online consultation</a></p>`) });
  }
  for (const [city, list] of byCity) {
    if (slugifyFilter(city) === "bhopal") continue;
    const path = `/doctors/in/${slugifyFilter(city)}`;
    pages.push({ path, title: `Doctors in ${city} — Book Online Consultation | InstantClinic`,
      description: `${list.length} doctor${list.length > 1 ? "s" : ""} in ${city} on InstantClinic: ${list.slice(0, 3).map((d) => drName(d.full_name)).join(", ")}. Fees dekho, appointment book karo.`,
      jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: `Doctors in ${city}`, path }])],
      body: wrap(`${crumbs([{ name: "Home", path: "/" }, { name: "Doctors", path: "/doctors" }, { name: `Doctors in ${city}` }])}<h1 class="font-display text-3xl font-semibold">Doctors in ${esc(city)}</h1><p class="mt-3 text-muted-foreground">Doctors in ${esc(city)} — specialty, fee, address aur registration details ke saath. Verified badge jahan registration checked hai.</p>${doctorList(list)}<p class="mt-6"><a href="/doctors">All doctors</a> · <a href="/online-consultation">Online consultation</a></p>`) });
  }
  return pages;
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
    .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*"/g, page.image ? `$1${attr(page.image)}"` : "$&")
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    // The homepage's Organization/WebSite data belongs to the homepage only.
    .replace(/\s*<script type="application\/ld\+json" data-seo-jsonld="1">[\s\S]*?<\/script>/g, "");
  const ld = page.jsonLd
    .map((d) => `    <script type="application/ld+json" data-seo-jsonld="1">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`)
    .join("\n");
  html = html.replace("</head>", `${ld}${page.headExtra ? `\n    ${page.headExtra}` : ""}\n  </head>`);
  return html.replace(/<!--static:start-->[\s\S]*?<!--static:end-->/, () => page.body);
};

export const buildPages = (docs: Doc[] | null, hospitals: { hospital: Doc; doctors: Doc[] }[] = [], facilityLabs: Doc[] = []): Page[] => {
  // Existing laboratories registered as doctor records join the Labs section.
  const labs = [...facilityLabs];
  for (const d of (docs ?? []).filter(isLabDoctor)) {
    const mapped = doctorToLab(d);
    if (!labs.some((l) => l.id === mapped.id)) labs.push(mapped);
  }
  const bhopal = docs && founderFirst(docs.filter((d) => slugifyFilter(extractPracticeCity(d.address) || "") === "bhopal"));
  const endo = docs && founderFirst(docs.filter((d) => slugifyFilter(d.specialty || "") === "endocrinology"));
  const pages: Page[] = [
    simplePage(PAGE_META.doctors, "Doctors", "Find a doctor near you — doctors across India, registration details on profiles",
      "Browse doctor profiles across India, compare fees and check appointment availability.", doctorList(docs ?? [])),
    { ...simplePage(PAGE_META.onlineConsultation, "Online Consultation",
      "Online doctor consultation in India — browse doctors and available appointment slots",
      "Compare doctors, consultation fees and available appointment times in India. Prepare your symptoms and medical records, then consult by secure in-site video. Your doctor will advise whether online care is suitable and whether you need a prescription or an in-person visit.",
      `<p class="mt-4"><a href="/doctors">Doctors dekhiye</a> · <a href="/practo-alternative">Practo alternative</a> · <a href="/doctors/in/bhopal">Doctors in Bhopal</a></p>${faqHtml(GEO_FAQS)}`), jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Online Consultation", path: "/online-consultation" }]), faqSchema(GEO_FAQS)] },
    simplePage(PAGE_META.forDoctors, "For doctors", "Grow your practice online — free doctor listing in India",
      "InstantClinic gives doctors a free, SEO-optimised profile, online and in-clinic appointment booking, secure in-site video consultations, PDF prescriptions and a real-time token queue — with no monthly subscription."),
    { path: "/about", title: "About InstantClinic | Verified Online Doctors in India",
      description: "Founded by Dr Prince Namdeo (MBBS, GMC Bhopal), InstantClinic helps patients in India find doctors with registration details on profiles, hospitals and labs and book online or in-clinic appointments with the fee shown upfront.",
      jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "About", path: "/about" }]),
        { "@context": "https://schema.org", "@type": "AboutPage", name: "About InstantClinic", url: `${SITE}/about`,
          mainEntity: { "@type": "Organization", "@id": `${SITE}/#organization`, name: "InstantClinic", alternateName: ENTITY_FACTS.alternateName, url: SITE,
            email: ENTITY_FACTS.email, sameAs: [ENTITY_FACTS.instagram], founder: founderSchema, description: ENTITY_FACTS.summary,
            identifier: { "@type": "PropertyValue", name: "MSME Udyam Registration Number", value: ENTITY_FACTS.udyam } } },
        faqSchema(GEO_FAQS)],
      body: wrap(`${crumbs([{ name: "Home", path: "/" }, { name: "About" }])}<h1 class="font-display text-3xl font-semibold">About InstantClinic</h1><p class="mt-3 text-muted-foreground">${esc(ENTITY_FACTS.summary)}</p><ul class="mt-6 space-y-2"><li>Founder: ${esc(ENTITY_FACTS.founder.name)} (${esc(ENTITY_FACTS.founder.credentials)}) — ${esc(ENTITY_FACTS.founder.role)}. <a href="${ENTITY_FACTS.founder.profileUrl}">Doctor profile</a></li><li>MSME Udyam registration: ${ENTITY_FACTS.udyam}</li><li>Contact: ${ENTITY_FACTS.email}</li><li>Patients: doctors with registration details on profiles, hospitals and diagnostic labs; fee shown before booking; secure in-site video consultation or in-clinic visit; Hindi and English.</li><li>Doctors: free listing; doctors set their own fee.</li></ul><p class="mt-6"><a href="/doctors">Doctors</a> · <a href="/online-consultation">Online consultation</a> · <a href="/practo-alternative">Practo alternative</a> · <a href="/labs">Diagnostic labs</a></p>${faqHtml(GEO_FAQS)}`) },
    landingPage(BHOPAL_LANDING, bhopal),
    landingPage(ENDOCRINOLOGY_LANDING, endo),
    ...(docs ?? []).filter((d) => d.id && d.full_name).map(profilePage),
    simplePage({ path: "/labs", title: "Diagnostic Labs Near You — Pathology Labs in India | InstantClinic",
      description: "InstantClinic par listed diagnostic laboratories dekho — city ke hisaab se lab chuno, address aur details check karo. Apni lab hai? Free mein register karo." },
      "Labs", "Diagnostic labs near you",
      "InstantClinic par listed laboratories — apne city ki lab chuno, address aur details dekho. Report ke baad doctor se salah ke liye doctors bhi yahin milenge — registration details profile par.",
      labList(labs)),
    ...hospitals.filter((x) => x.hospital.id && x.hospital.name).map((x) => hospitalPage(x.hospital, x.doctors)),
    ...labs.filter((l) => l.id && l.name).map(labPage),
    ...COMPETITORS.map(competitorPage),
    ...filterPages(docs ?? []),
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
      const env = loadEnv(config.mode, config.root, "VITE_");
      const docs = await fetchDoctors(env);
      const { hospitals, labs } = await fetchHospitals(env);
      if (!docs) config.logger.warn("[prerender] doctor list unavailable — pages written without doctor entries");
      const pages = buildPages(docs, hospitals, labs);
      for (const page of pages) {
        const dir = path.join(outDir, ...page.path.split("/").filter(Boolean));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), renderPage(base, page));
      }
      // Regenerate dist/sitemap.xml: keep the curated static entries, drop
      // stale doctor/hospital URLs, and list EVERY approved doctor and
      // hospital so new listings are indexable without a manual sitemap edit.
      try {
        const today = new Date().toISOString().slice(0, 10);
        const curated = new Map<string, string>();
        const staticFile = path.join(config.root, "public", "sitemap.xml");
        if (fs.existsSync(staticFile)) {
          for (const m of fs.readFileSync(staticFile, "utf8").matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)) {
            const loc = m[1];
            if (/\/(d|h|lab)\//.test(loc)) continue; // doctor/hospital/lab URLs rebuilt below
            curated.set(loc, m[2] || today);
          }
        }
        for (const page of pages) if (!curated.has(`${SITE}${page.path}`)) curated.set(`${SITE}${page.path}`, today);
        for (const d of docs ?? []) {
          if (d.id && d.full_name) curated.set(`${SITE}${doctorPath(d.id, d.full_name)}`, String(d.updated_at || today).slice(0, 10));
        }
        for (const x of hospitals) {
          curated.set(`${SITE}${hospitalPath(x.hospital.id)}`, String(x.hospital.updated_at || today).slice(0, 10));
        }
        for (const l of labs) {
          if (l.id && l.name) curated.set(`${SITE}${labPath(l.id, l.name)}`, String(l.updated_at || today).slice(0, 10));
        }
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated at build: curated pages + every approved doctor/hospital/lab. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...curated.entries()].map(([loc, lastmod]) => `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}\n</urlset>\n`;
        fs.writeFileSync(path.join(outDir, "sitemap.xml"), xml);
        config.logger.info(`[prerender] sitemap.xml: ${curated.size} URLs (${(docs ?? []).length} doctors, ${hospitals.length} hospitals, ${labs.length} labs)`);
      } catch (e) {
        config.logger.warn(`[prerender] sitemap regeneration failed: ${e}`);
      }
      // llms.txt for AI assistants (ChatGPT/Gemini/Perplexity/Claude):
      // entity facts + every real listed doctor/hospital/lab, regenerated
      // each build so new listings are citable without a manual edit.
      try {
        const llmsLabs = [...labs]; for (const d of (docs ?? []).filter(isLabDoctor)) { const m = doctorToLab(d); if (!llmsLabs.some((l) => l.id === m.id)) llmsLabs.push(m); }
        fs.writeFileSync(path.join(outDir, "llms.txt"), buildLlmsTxt(docs ?? [], hospitals, llmsLabs));
        config.logger.info("[prerender] llms.txt written");
      } catch (e) { config.logger.warn(`[prerender] llms.txt failed: ${e}`); }
      config.logger.info(`[prerender] wrote ${pages.length} static pages`);
    },
  };
};
