import { drName } from "@/lib/doctorName";
import NoIndex from "@/components/NoIndex";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import DoctorRecruitCta from "@/components/site/DoctorRecruitCta";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Phone, Globe, Loader2, ExternalLink, Stethoscope } from "lucide-react";
import { applySeo } from "@/lib/seo";
import ManualDoctorBookDialog from "@/components/hospital/ManualDoctorBookDialog";
import { doctorPath } from "@/lib/doctorSlug";
import { hospitalSeo } from "@/lib/hospitalSeo";
import { slugifyFilter, breadcrumbListSchema } from "@/lib/seoLanding";

/** Hospital record embedded by prerender.plugin.ts in the static HTML. */
const readPrerenderedHospital = (id?: string) => {
  if (!id || typeof document === "undefined") return null;
  try {
    const el = document.getElementById("hospital-prerender-data");
    if (!el?.textContent) return null;
    const data = JSON.parse(el.textContent);
    if (!data?.hospital?.name || String(data.hospital.id) !== String(id)) return null;
    return data as { hospital: any; doctors: any[] };
  } catch { return null; }
};

const applyHospitalSeo = (h: any, docs: any[]) => {
  const seo = hospitalSeo(h, docs);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Doctors", path: "/doctors" },
    ...(h.city ? [{ name: `Doctors in ${h.city}`, path: `/doctors/in/${slugifyFilter(h.city)}` }] : []),
    { name: h.name, path: `/h/${h.id}` },
  ];
  applySeo({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    image: h.logo_url || undefined,
    keywords: [h.name, h.city && `${h.name} ${h.city}`, h.city && `hospital in ${h.city}`,
      ...seo.specialties.map((sp) => h.city ? `${sp} doctor in ${h.city}` : `${sp} doctor`),
      "book doctor appointment", "InstantClinic"].filter(Boolean) as string[],
    jsonLd: [seo.schema, breadcrumbListSchema(trail)],
  });
};

const HospitalPublic = () => {
  const { id } = useParams<{ id: string }>();
  const prerendered = readPrerenderedHospital(id);
  const [loading, setLoading] = useState(!prerendered);
  const [hospital, setHospital] = useState<any>(prerendered?.hospital ?? null);
  const [doctors, setDoctors] = useState<any[]>((prerendered?.doctors ?? []).map((d: any) => ({ ...d, name: d.full_name, manual: false })));
  const [fetchFailed, setFetchFailed] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      const pre = readPrerenderedHospital(id);
      if (pre) applyHospitalSeo(pre.hospital, pre.doctors);
      else setLoading(true);
      const { data: h, error: hErr } = await supabase
        .from("hospitals")
        .select(
          "id, name, kind, description, city, address, website, logo_url, instagram_url, facebook_url, youtube_url, status, created_at"
        )
        .eq("id", id)
        .eq("status", "approved")
        .maybeSingle();
      let hospitalRow: any = h ?? null;
      // Contact details (phone/email) are only readable by signed-in users.
      if (hospitalRow) {
        const { data: session } = await supabase.auth.getSession();
        if (session.session) {
          const { data: contact } = await supabase
            .from("hospitals")
            .select("phone, email")
            .eq("id", hospitalRow.id)
            .maybeSingle();
          if (contact) hospitalRow = { ...hospitalRow, ...contact };
        }
      }
      if (hospitalRow) setHospital(hospitalRow);
      else if (hErr && !pre) setFetchFailed(true);
      // On error/empty with prerendered data, keep showing that page (no noindex).
      const h2 = hospitalRow;
      if (h) {
        const [{ data: hd }, { data: sp }, { data: manual }] = await Promise.all([
          supabase.from("hospital_doctors").select("id, doctors(id, specialty, qualifications, experience_years, photo_url, user_id, status)").eq("hospital_id", h.id),
          supabase.from("hospital_social_posts").select("*").eq("hospital_id", h.id).order("created_at", { ascending: false }),
          supabase
            .from("hospital_doctor_submissions")
            .select("id, full_name, specialty, qualifications, experience_years, photo_url, bio, slot_minutes")
            .eq("hospital_id", h.id)
            .eq("status", "approved")
            .order("created_at", { ascending: false }),
        ]);
        const rows = (hd ?? []).filter((r: any) => r.doctors?.status === "approved");
        const userIds = rows.map((r: any) => r.doctors?.user_id).filter(Boolean);
        let names: Record<string, string> = {};
        if (userIds.length) {
          const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
          (profs ?? []).forEach((p) => { names[p.user_id] = p.full_name ?? "Doctor"; });
        }
        const doctorList = [
          ...rows.map((r: any) => ({ ...r.doctors, name: names[r.doctors.user_id] ?? "Doctor", manual: false })),
          ...(manual ?? []).map((m: any) => ({ ...m, name: m.full_name, manual: true })),
        ];
        setDoctors(doctorList);
        setPosts(sp ?? []);

        applyHospitalSeo(h2 ?? h, doctorList);
      }
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) {
    return <main className="min-h-screen grid place-items-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-primary" /></main>;
  }

  if (!hospital && fetchFailed) {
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

  if (!hospital) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="container pt-32 pb-24 text-center">
          <NoIndex /><h1 className="font-display text-3xl font-semibold">Facility not found</h1>
          <p className="text-muted-foreground mt-2">This hospital or clinic page isn't available.</p>
          <Link to="/doctors"><Button variant="hero" className="mt-6 rounded-full">Browse doctors</Button></Link>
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
            <Link to="/doctors" className="hover:text-foreground">Doctors</Link>
            {hospital.city && <>{" / "}<Link to={`/doctors/in/${slugifyFilter(hospital.city)}`} className="hover:text-foreground">Doctors in {hospital.city}</Link></>}
            {" / "}<span>{hospital.name}</span>
          </nav>
          <Badge className="bg-primary/10 text-primary capitalize">{hospital.kind}</Badge>
          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight mt-3">{hospital.name}</h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {(hospital.address || hospital.city) && (
              <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4" />{[hospital.address, hospital.city].filter(Boolean).join(", ")}</span>
            )}
            {hospital.phone && <a href={`tel:${hospital.phone}`} className="inline-flex items-center gap-2 hover:text-foreground"><Phone className="w-4 h-4" />{hospital.phone}</a>}
            {hospital.website && <a href={hospital.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-foreground"><Globe className="w-4 h-4" />Website</a>}
          </div>
          {hospital.description
            ? <p className="mt-6 text-muted-foreground leading-relaxed whitespace-pre-line">{hospital.description}</p>
            : <p className="mt-6 text-muted-foreground leading-relaxed">{hospital.name} is listed on InstantClinic{hospital.city ? ` in ${hospital.city}` : ""}. See its doctors below and book an online or in-clinic appointment.</p>}
          <nav className="mt-6 flex flex-wrap gap-3 text-sm" aria-label="Related">
            {hospital.city && <Link to={`/doctors/in/${slugifyFilter(hospital.city)}`} className="text-primary hover:underline">Doctors in {hospital.city}</Link>}
            {Array.from(new Set(doctors.map((d: any) => d.specialty).filter(Boolean))).map((sp: string) => (
              <Link key={sp} to={`/doctors/specialty/${slugifyFilter(sp)}`} className="text-primary hover:underline">{sp} doctors</Link>
            ))}
            <Link to="/online-consultation" className="text-primary hover:underline">Online consultation</Link>
          </nav>
        </div>
      </section>

      <section className="pb-12" aria-labelledby="hospital-doctors">
        <div className="container max-w-4xl">
          <h2 id="hospital-doctors" className="font-display text-2xl font-semibold tracking-tight mb-5">Our doctors</h2>
          {doctors.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {doctors.map((d) => (
                <Card key={d.id} className="p-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 grid place-items-center shrink-0 overflow-hidden">
                    {d.photo_url ? <img src={d.photo_url} alt={`${drName(d.name)}`} className="w-full h-full object-cover" loading="lazy" /> : <Stethoscope className="w-5 h-5 text-primary" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium truncate">{drName(d.name)}</h3>
                    <p className="text-xs text-muted-foreground truncate">{[d.specialty, d.manual ? d.qualifications : null, d.experience_years ? `${d.experience_years} yrs` : null].filter(Boolean).join(" · ")}</p>
                  </div>
                  {d.manual ? (
                    <ManualDoctorBookDialog
                      submissionId={d.id}
                      hospitalId={hospital.id}
                      doctorName={d.name}
                      slotMinutes={d.slot_minutes ?? 15}
                    />
                  ) : (
                    <Link to={doctorPath(d.id, d.name)}><Button size="sm" variant="soft">View</Button></Link>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">Doctors will be listed here soon.</p>
          )}
        </div>
      </section>

      {!!posts.length && (
        <section className="pb-20" aria-labelledby="hospital-social">
          <div className="container max-w-4xl">
            <h2 id="hospital-social" className="font-display text-2xl font-semibold tracking-tight mb-5">Latest posts</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {posts.map((p) => (
                <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="block">
                  <Card className="p-5 hover:shadow-elevated transition-smooth h-full">
                    <div className="text-xs uppercase tracking-wider text-primary font-semibold">{p.platform}</div>
                    <div className="mt-2 text-sm font-medium">{p.caption || "View post"}</div>
                    <div className="mt-3 text-xs text-muted-foreground inline-flex items-center gap-1">Open <ExternalLink className="w-3 h-3" /></div>
                  </Card>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="pb-20">
        <div className="container max-w-4xl">
          <DoctorRecruitCta className="mb-4" />
          <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-3">
              <Building2 className="w-5 h-5 text-primary" />
              <p className="text-sm text-muted-foreground">Own a hospital or clinic? List it on InstantClinic.</p>
            </div>
            <Link to="/hospital"><Button variant="hero" className="rounded-full">Register your facility</Button></Link>
          </Card>
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default HospitalPublic;
