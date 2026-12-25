import NoIndex from "@/components/NoIndex";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FlaskConical, MapPin, Phone, Globe, Loader2 } from "lucide-react";
import { applySeo } from "@/lib/seo";
import { labSeo, labPath, isLabDoctor, doctorToLab } from "@/lib/labSeo";
import { slugifyFilter, breadcrumbListSchema } from "@/lib/seoLanding";

/** Lab record embedded by prerender.plugin.ts in the static HTML. */
const readPrerenderedLab = (id?: string) => {
  if (!id || typeof document === "undefined") return null;
  try {
    const el = document.getElementById("lab-prerender-data");
    if (!el?.textContent) return null;
    const data = JSON.parse(el.textContent);
    if (!data?.name || String(data.id) !== String(id)) return null;
    return data;
  } catch { return null; }
};

const applyLabSeo = (h: any) => {
  const seo = labSeo(h);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Labs", path: "/labs" },
    { name: h.name, path: labPath(h.id, h.name) },
  ];
  applySeo({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    image: h.logo_url || undefined,
    keywords: [h.name, h.city && `${h.name} ${h.city}`, h.city && `diagnostic lab in ${h.city}`,
      h.city && `pathology lab in ${h.city}`, "blood test", "InstantClinic"].filter(Boolean) as string[],
    jsonLd: [seo.schema, breadcrumbListSchema(trail)],
  });
};

const LabPublic = () => {
  const { id } = useParams<{ id: string }>();
  const prerendered = readPrerenderedLab(id);
  const [loading, setLoading] = useState(!prerendered);
  const [lab, setLab] = useState<any>(prerendered ?? null);
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      const pre = readPrerenderedLab(id);
      if (pre) applyLabSeo(pre);
      else setLoading(true);
      const { data: h, error } = await supabase
        .from("hospitals")
        .select("id, name, kind, description, city, address, website, logo_url, instagram_url, facebook_url, youtube_url, status, created_at")
        .eq("id", id)
        .eq("status", "approved")
        .eq("kind", "lab")
        .maybeSingle();
      let row: any = h ?? null;
      if (row) {
        const { data: session } = await supabase.auth.getSession();
        if (session.session) {
          const { data: contact } = await supabase.from("hospitals").select("phone, email").eq("id", row.id).maybeSingle();
          if (contact) row = { ...row, ...contact };
        }
        setLab(row);
        applyLabSeo(row);
      } else if (!pre) {
        // Existing laboratories registered as doctor records.
        const { data: docData } = await supabase.functions.invoke("public-doctors", { body: { limit: 500 } });
        const found = ((docData?.doctors ?? []) as any[]).find((d) => String(d.id) === String(id) && isLabDoctor(d));
        if (found) { const mapped = doctorToLab(found); setLab(mapped); applyLabSeo(mapped); }
        else if (error) setFetchFailed(true);
      } else if (error && !pre) {
        setFetchFailed(true);
      }
      // On error/empty with prerendered data, keep showing that page (no noindex).
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) {
    return <main className="min-h-screen grid place-items-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-primary" /></main>;
  }

  if (!lab && fetchFailed) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="container pt-32 pb-24 text-center">
          <h1 className="font-display text-3xl font-semibold">Page temporarily unavailable</h1>
          <p className="text-muted-foreground mt-2">Please try again in a moment.</p>
          <Button variant="hero" className="mt-6 rounded-full" onClick={() => window.location.reload()}>Retry</Button>
        </div>
        <Footer />
      </main>
    );
  }

  if (!lab) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="container pt-32 pb-24 text-center">
          <NoIndex /><h1 className="font-display text-3xl font-semibold">Lab not found</h1>
          <p className="text-muted-foreground mt-2">This laboratory page isn't available.</p>
          <Link to="/labs"><Button variant="hero" className="mt-6 rounded-full">Browse labs</Button></Link>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <section className="pt-32 pb-12">
        <div className="container max-w-4xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>{" / "}
            <Link to="/labs" className="hover:text-foreground">Labs</Link>
            {" / "}<span>{lab.name}</span>
          </nav>
          <Badge className="bg-primary/10 text-primary">Diagnostic Lab</Badge>
          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight mt-3">{lab.name}</h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {(lab.address || lab.city) && (
              <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4" />{[lab.address, lab.city].filter(Boolean).join(", ")}</span>
            )}
            {lab.phone && <a href={`tel:${lab.phone}`} className="inline-flex items-center gap-2 hover:text-foreground"><Phone className="w-4 h-4" />{lab.phone}</a>}
            {lab.website && <a href={lab.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-foreground"><Globe className="w-4 h-4" />Website</a>}
          </div>
          {lab.description
            ? <p className="mt-6 text-muted-foreground leading-relaxed whitespace-pre-line">{lab.description}</p>
            : <p className="mt-6 text-muted-foreground leading-relaxed">{lab.name} is a diagnostic laboratory listed on InstantClinic{lab.city ? ` in ${lab.city}` : ""}. Test aur report ke baad doctor ki salah ke liye doctors yahin book kar sakte hain — registration details profile par.</p>}
          <nav className="mt-6 flex flex-wrap gap-3 text-sm" aria-label="Related">
            <Link to="/labs" className="text-primary hover:underline">All labs</Link>
            {lab.city && <Link to={`/doctors/in/${slugifyFilter(lab.city)}`} className="text-primary hover:underline">Doctors in {lab.city}</Link>}
            <Link to="/online-consultation" className="text-primary hover:underline">Online consultation</Link>
          </nav>
        </div>
      </section>

      <section className="pb-20">
        <div className="container max-w-4xl">
          <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-3">
              <FlaskConical className="w-5 h-5 text-primary" />
              <p className="text-sm text-muted-foreground">Apni laboratory hai? InstantClinic par free listing karo.</p>
            </div>
            <Link to="/hospital?kind=lab"><Button variant="hero" className="rounded-full">Register your lab</Button></Link>
          </Card>
        </div>
      </section>
      <Footer />
    </main>
  );
};

export default LabPublic;
