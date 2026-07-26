CREATE TYPE public.hospital_status AS ENUM ('pending','approved','suspended');

CREATE TABLE public.hospitals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_user_id UUID NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'hospital',
  description TEXT,
  city TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  logo_url TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  youtube_url TEXT,
  status public.hospital_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX hospitals_owner_unique ON public.hospitals(owner_user_id);

GRANT SELECT ON public.hospitals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospitals TO authenticated;
GRANT ALL ON public.hospitals TO service_role;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved hospitals" ON public.hospitals
  FOR SELECT USING (status = 'approved');
CREATE POLICY "Owners can view own hospital" ON public.hospitals
  FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
CREATE POLICY "Owners can create own hospital" ON public.hospitals
  FOR INSERT TO authenticated WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners can update own hospital" ON public.hospitals
  FOR UPDATE TO authenticated USING (owner_user_id = auth.uid()) WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Admins can manage hospitals" ON public.hospitals
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.protect_hospital_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.protect_hospital_status() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_hospital_insert_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := 'pending';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.guard_hospital_insert_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER hospitals_protect_status BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.protect_hospital_status();
CREATE TRIGGER hospitals_guard_insert BEFORE INSERT ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.guard_hospital_insert_status();
CREATE TRIGGER hospitals_updated_at BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.owns_hospital(_user UUID, _hospital UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.hospitals h WHERE h.id = _hospital AND h.owner_user_id = _user)
$$;
REVOKE EXECUTE ON FUNCTION public.owns_hospital(uuid, uuid) FROM PUBLIC, anon;

CREATE TABLE public.hospital_doctors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, doctor_id)
);
GRANT SELECT ON public.hospital_doctors TO anon;
GRANT SELECT, INSERT, DELETE ON public.hospital_doctors TO authenticated;
GRANT ALL ON public.hospital_doctors TO service_role;
ALTER TABLE public.hospital_doctors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view doctors of approved hospitals" ON public.hospital_doctors
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.hospitals h WHERE h.id = hospital_id AND h.status = 'approved'));
CREATE POLICY "Owners can view own hospital doctors" ON public.hospital_doctors
  FOR SELECT TO authenticated USING (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Owners can add hospital doctors" ON public.hospital_doctors
  FOR INSERT TO authenticated WITH CHECK (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Owners can remove hospital doctors" ON public.hospital_doctors
  FOR DELETE TO authenticated USING (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Admins can manage hospital doctors" ON public.hospital_doctors
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.hospital_social_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT 'instagram',
  url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hospital_social_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospital_social_posts TO authenticated;
GRANT ALL ON public.hospital_social_posts TO service_role;
ALTER TABLE public.hospital_social_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view posts of approved hospitals" ON public.hospital_social_posts
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.hospitals h WHERE h.id = hospital_id AND h.status = 'approved'));
CREATE POLICY "Owners can view own hospital posts" ON public.hospital_social_posts
  FOR SELECT TO authenticated USING (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Owners can create hospital posts" ON public.hospital_social_posts
  FOR INSERT TO authenticated WITH CHECK (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Owners can update hospital posts" ON public.hospital_social_posts
  FOR UPDATE TO authenticated USING (public.owns_hospital(auth.uid(), hospital_id)) WITH CHECK (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Owners can delete hospital posts" ON public.hospital_social_posts
  FOR DELETE TO authenticated USING (public.owns_hospital(auth.uid(), hospital_id));
CREATE POLICY "Admins can manage hospital posts" ON public.hospital_social_posts
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER hospital_posts_updated_at BEFORE UPDATE ON public.hospital_social_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();