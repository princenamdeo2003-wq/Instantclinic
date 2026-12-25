# Project rules
- Local city links and city-route filtering share the practice-city resolver so links lead to matching approved doctors; only explicit city names in saved addresses qualify.
- City exploration Maps URLs use the verified practice-city allowlist and must not represent clinic branches; clinic Maps links come only from the shared contact card.
- Keep clinic contact details in the shared local-business card; missing address and listing fields must be omitted rather than guessed.
- Share patient-preparation guidance and FAQ answers across public consultation pages so visible answers and FAQ structured data stay consistent.
- The uploaded health assistant shares one intake UI on the public and patient pages; health-assistant is stateless and requires consent before Gateway processing to avoid duplicating private records.
- Keep deterministic bilingual emergency screening in the shared health-safety module before assessment; never present an online booking action as emergency care.
- Health-assistant calls use the typed Gateway SDK on the server and stream progress through NDJSON; preserve the existing homepage symptom model during unrelated integration work.
- Search titles, landing copy and doctor-profile head values live in `src/lib/seoLanding.ts` and `src/lib/doctorSeo.ts` (no React or `@/` imports) so the pages and the build-time static HTML in `prerender.plugin.ts` cannot drift apart.
- Doctor names render through `drName` in `src/lib/doctorName.ts`, because saved names may already carry a "Dr" prefix.
- `public/sitemap.xml` is the only sitemap named in robots.txt and lists only indexable pages with real content; JSON-LD written into HTML carries `data-seo-jsonld="1"` so `applySeo` replaces it instead of duplicating it.

- Keep Index eagerly imported and other route pages lazy inside one Suspense around Routes to avoid downloading unrelated screens before homepage paint.
