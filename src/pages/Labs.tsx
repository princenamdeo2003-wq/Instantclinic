import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FlaskConical, MapPin, Loader2 } from "lucide-react";
import { applySeo } from "@/lib/seo";
import { labPath, isLabDoctor, doctorToLab } from "@/lib/labSeo";
import { breadcrumbListSchema } from "@/lib/seoLanding";

type Lab = { id: string; name: string; city: string | null; address: string | null; description: string | null; logo_url: string | null };

const Labs = () => {
  const [loading, setLoading] = useState(true);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [city, setCity] = useState("all");

  useEffect(() => {
    applySeo({
      title: "Diagnostic Labs Near You — Pathology Labs in India | InstantClinic",
      description: "InstantClinic par listed diagnostic laboratories dekho — city ke hisaab se lab chuno, address aur details check karo. Apni lab hai? Free mein register karo.",
      canonical: "https://www.instantclinic.online/labs",
      keywords: ["diagnostic lab near me", "pathology lab", "blood test lab", "lab test near me", "InstantClinic labs"],
      jsonLd: [breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Labs", path: "/labs" }])],
    });
    (async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("id, name, city, address, description, logo_url")
        .eq("status", "approved")
        .eq("kind", "lab")
        .order("created_at", { ascending: false })
        .limit(200);
      // Existing laboratories registered as doctor records also belong here.
      const { data: docData } = await supabase.functions.invoke("public-doctors", { body: { limit: 500 } });
      const labDoctors = ((docData?.doctors ?? []) as any[]).filter(isLabDoctor).map(doctorToLab);
      const merged = [...((data ?? []) as Lab[])];
      for (const l of labDoctors) if (!merged.some((x) => x.id === l.id)) merged.push(l as Lab);
      setLabs(merged);
      setLoading(false);
    })();
  }, []);

  const cities = useMemo(
    () => Array.from(new Set(labs.map((l) => l.city).filter(Boolean))) as string[],
    [labs],
  );
  const shown = city === "all" ? labs : labs.filter((l) => l.city === city);

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <section className="pt-28 pb-16">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link>{" / "}<span>Labs</span>
          </nav>
          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight">Diagnostic labs</h1>
          <p className="mt-3 text-muted-foreground max-w-2xl">
            InstantClinic par listed laboratories — apne city ki lab chuno, address aur details dekho.
            Report ke baad doctor se salah ke liye <Link to="/doctors" className="text-primary hover:underline">verified doctors</Link> bhi yahin milenge.
          </p>

          {cities.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter labs by city">
              <Button size="sm" variant={city === "all" ? "hero" : "soft"} className="rounded-full" onClick={() => setCity("all")}>All cities</Button>
              {cities.map((c) => (
                <Button key={c} size="sm" variant={city === c ? "hero" : "soft"} className="rounded-full" onClick={() => setCity(c)}>{c}</Button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid place-items-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : shown.length ? (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {shown.map((l) => (
                <Card key={l.id} className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 grid place-items-center shrink-0 overflow-hidden">
                      {l.logo_url ? <img src={l.logo_url} alt={l.name} className="w-full h-full object-cover" loading="lazy" /> : <FlaskConical className="w-5 h-5 text-primary" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-medium truncate">{l.name}</h2>
                      {(l.address || l.city) && (
                        <p className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />{[l.address, l.city].filter(Boolean).join(", ")}
                        </p>
                      )}
                      {l.description && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{l.description}</p>}
                    </div>
                    <Badge className="bg-primary/10 text-primary shrink-0">Lab</Badge>
                  </div>
                  <Link to={labPath(l.id, l.name)} className="mt-4 inline-block">
                    <Button size="sm" variant="soft">View lab</Button>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="mt-8 p-8 text-center">
              <FlaskConical className="w-8 h-8 text-primary mx-auto" />
              <h2 className="font-display text-xl font-semibold mt-3">Labs jald aa rahi hain</h2>
              <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                Abhi koi laboratory listed nahi hai. Aapki apni lab hai toh free mein register karo — review ke baad profile live hogi aur patients aapko search mein dhundh sakenge.
              </p>
            </Card>
          )}

          <Card className="mt-8 p-6 flex flex-wrap items-center justify-between gap-4">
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

export default Labs;
