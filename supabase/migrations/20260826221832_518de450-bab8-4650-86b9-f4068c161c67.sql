CREATE TABLE public.job_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  college text not null,
  location text,
  post_type text not null default 'JR',
  specialty text,
  stipend text,
  last_date date,
  apply_link text,
  details text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

GRANT SELECT ON public.job_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_posts TO authenticated;
GRANT ALL ON public.job_posts TO service_role;

ALTER TABLE public.job_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published job posts"
ON public.job_posts FOR SELECT
USING (published = true OR private.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert job posts"
ON public.job_posts FOR INSERT TO authenticated
WITH CHECK (private.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update job posts"
ON public.job_posts FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'))
WITH CHECK (private.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete job posts"
ON public.job_posts FOR DELETE TO authenticated
USING (private.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_job_posts_updated_at
BEFORE UPDATE ON public.job_posts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();