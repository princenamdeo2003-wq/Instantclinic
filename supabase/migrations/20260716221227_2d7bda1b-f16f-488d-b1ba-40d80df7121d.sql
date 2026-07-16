
CREATE TABLE public.seo_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  url text NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  http_status integer,
  jsonld_count integer,
  jsonld_valid boolean,
  jsonld_types text[] DEFAULT '{}',
  jsonld_errors text,
  gsc_coverage text,
  gsc_verdict text,
  gsc_rich_results jsonb,
  last_crawl timestamptz,
  notes text
);
CREATE INDEX seo_checks_run_id_idx ON public.seo_checks (run_id, checked_at DESC);
CREATE INDEX seo_checks_url_checked_idx ON public.seo_checks (url, checked_at DESC);

GRANT SELECT ON public.seo_checks TO authenticated;
GRANT ALL ON public.seo_checks TO service_role;

ALTER TABLE public.seo_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view SEO checks"
ON public.seo_checks
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
