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

const HospitalPublic = () => {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [hospital, setHospital] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      const { data: h } = await supabase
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
      setHospital(hospitalRow);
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
        setDoctors([
          ...rows.map((r: any) => ({ ...r.doctors, name: names[r.doctors.user_id] ?? "Doctor", manual: false })),
          ...(manual ?? []).map((m: any) => ({ ...m, name: m.full_name, manual: true })),
        ]);
        setPosts(sp ?? []);

        const origin = "https://www.instantclinic.online";
        applySeo({
          title: `${h.name}${h.city ? ` in ${h.city}` : ""} | InstantClinic`,
          description: (h.description || `${h.name} — book appointments with verified doctors${h.city ? ` in ${h.city}` : ""} on InstantClinic.`).slice(0, 158),
          canonical: `${origin}/h/${h.id}`,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": h.kind === "clinic" ? "MedicalClinic" : "Hospital",
              name: h.name,
              url: `${origin}/h/${h.id}`,
              description: h.description || undefined,
              telephone: h2?.phone || undefined,
              sameAs: [h.instagram_url, h.facebook_url, h.youtube_url, h.website].filter(Boolean),
              address: h.address || h.city ? { "@type": "PostalAddress", streetAddress: h.address || undefined, addressLocality: h.city || undefined, addressCountry: "IN" } : undefined,
            },
          ],
        });
      }
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) {
    return <main className="min-h-screen grid place-items-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-primary" /></main>;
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
      <section className="pt-28 pb-12">
        <div className="container max-w-4xl">
          <Badge className="bg-primary/10 text-primary capitalize">{hospital.kind}</Badge>
          <h1 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight mt-3">{hospital.name}</h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {(hospital.address || hospital.city) && (
              <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4" />{[hospital.address, hospital.city].filter(Boolean).join(", ")}</span>
            )}
            {hospital.phone && <a href={`tel:${hospital.phone}`} className="inline-flex items-center gap-2 hover:text-foreground"><Phone className="w-4 h-4" />{hospital.phone}</a>}
            {hospital.website && <a href={hospital.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-foreground"><Globe className="w-4 h-4" />Website</a>}
          </div>
          {hospital.description && <p className="mt-6 text-muted-foreground leading-relaxed whitespace-pre-line">{hospital.description}</p>}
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
