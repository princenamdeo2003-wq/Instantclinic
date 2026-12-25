import { drName } from "@/lib/doctorName";
import NoIndex from "@/components/NoIndex";
import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { waDigits, waLink } from "@/lib/whatsapp";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Stethoscope, MapPin, IndianRupee, MessageCircle, Clock, Building2, Video, HelpCircle, ExternalLink, ArrowLeft, Heart, Share2, ShieldCheck, User, GraduationCap, BadgeCheck, CalendarClock, Sparkles } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { toast } from "sonner";
import { applySeo } from "@/lib/seo";
import { analytics } from "@/lib/analytics";
import { doctorPath } from "@/lib/doctorSlug";
import { doctorSeo } from "@/lib/doctorSeo";
import { hasValidRegistrationNo, isVerifiedDoctor, scrubBioContacts } from "@/lib/doctorVerification";
import { slugifyFilter } from "@/lib/seoLanding";
import { SITE_URL, medicalClinicSchema, organizationSchema } from "@/lib/seoHelpers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import DoctorRecruitCta from "@/components/site/DoctorRecruitCta";
import DoctorReviews from "@/components/DoctorReviews";
import { useAuth } from "@/hooks/useAuth";

const buildFaqs = (doc: any) => {
  const name = `${drName(doc.full_name ?? doc.profile?.full_name ?? "")}`.trim();
  const specialty = doc.specialty || "general medicine";
  const fee = doc.consultation_fee ? `₹${Number(doc.consultation_fee).toLocaleString("en-IN")}` : "the listed consultation fee";
  const address = doc.address || "the clinic address shown on this page";
  const hours = doc.clinic_visit_hours || "the visit hours listed on this page";
  return [
    {
      q: `How do I book an appointment with ${name}?`,
      a: `You can book an online video consultation or an in-clinic visit with ${name} directly on this page using the "Book online consult" or "Book clinic visit" buttons. You'll get an instant confirmation on InstantClinic.`,
    },
    {
      q: `What is ${name}'s consultation fee?`,
      a: `${name}'s consultation fee is ${fee}. You can pay securely using UPI (GPay, PhonePe, Paytm) by scanning the QR code on this profile.`,
    },
    {
      q: `What is ${name}'s specialty and qualifications?`,
      a: `${name} specializes in ${specialty}${doc.qualifications ? ` and holds the following qualifications: ${doc.qualifications}` : ""}. ${doc.experience_years ? `With ${doc.experience_years}+ years of experience, ` : ""}${isVerifiedDoctor(doc) ? `${name} is a verified doctor on InstantClinic` : `${name} is listed on InstantClinic`}${hasValidRegistrationNo(doc.registration_no) ? ` (Reg. No. ${doc.registration_no}${doc.registration_council ? `, ${doc.registration_council}` : ""})` : " (registration details pending verification)"}.`,
    },
    {
      q: `Where is ${name}'s clinic located?`,
      a: `${name}'s clinic is at ${address}. Visit hours: ${hours}. You can open the location directly in Google Maps from this page.`,
    },
    {
      q: `Can I consult ${name} online over video?`,
      a: `Yes. ${name} offers online video consultations on InstantClinic. Pick a slot, pay the fee, and join the secure video call from your browser at the booked time — no app install required.`,
    },
    {
      q: `How can I contact ${name} on WhatsApp?`,
      a: `For privacy, ${name}'s WhatsApp is shared only after the doctor confirms your appointment on InstantClinic. Book a consultation on this page to get started.`,
    },

  ];
};

const mergeDoctor = (doc: any) => ({ ...doc, profile: { full_name: doc.full_name, phone: null } });

/** Doctor record embedded by prerender.plugin.ts in the static HTML. */
const readPrerenderedDoctor = (id?: string) => {
  if (!id || typeof document === "undefined") return null;
  try {
    const el = document.getElementById("doctor-prerender-data");
    if (!el?.textContent) return null;
    const doc = JSON.parse(el.textContent);
    if (!doc?.full_name || String(doc.id) !== String(id)) return null;
    return mergeDoctor(doc);
  } catch { return null; }
};

const applyDoctorSeo = (doc: any) => {
  if (!doc?.full_name) return;
  const { name, city, title, description: desc, canonical, physician } = doctorSeo(doc);
  const keywords = [
    name, doc.full_name, `${name} InstantClinic`, `${doc.full_name} InstantClinic`,
    `${name} doctor`, `${name} contact`, `${name} reviews`, `${name} clinic address`,
    `${name} book appointment online`, `${name} appointment`, `${name} online consultation`,
    doc.specialty, doc.specialty && `${doc.specialty} doctor`, doc.specialty && `best ${doc.specialty}`,
    city && `${doc.specialty ?? "doctor"} in ${city}`, city && `${name} ${city}`,
    doc.qualifications, "book doctor appointment", "online doctor consultation", "InstantClinic",
  ].filter(Boolean) as string[];
  const faqs = buildFaqs(mergeDoctor(doc));
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  const breadcrumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Doctors", item: `${SITE_URL}/doctors` },
    ...(doc.specialty ? [{ "@type": "ListItem", position: 3, name: `${doc.specialty} doctors`,
      item: `${SITE_URL}/doctors/specialty/${doc.specialty.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` }] : []),
    { "@type": "ListItem", position: doc.specialty ? 4 : 3, name, item: canonical } ] };
  const clinicLd = (doc.address || doc.clinic_map_url) ? medicalClinicSchema({
    name: `${name} Clinic`, url: canonical, image: doc.photo_url || undefined,
    address: doc.address || undefined,
    city: city || undefined, hasMap: doc.clinic_map_url || undefined,
    openingHours: doc.clinic_visit_hours || undefined,
    priceRange: doc.consultation_fee ? "₹₹" : undefined }) : null;
  physician["@id"] = `${canonical}#physician`;
  const medWebPage = { "@context": "https://schema.org", "@type": "MedicalWebPage", "@id": canonical,
    name: title, url: canonical, description: desc, inLanguage: "en-IN",
    mainEntity: { "@id": `${canonical}#physician` },
    audience: { "@type": "MedicalAudience", audienceType: "Patient" },
    about: doc.specialty ? { "@type": "MedicalSpecialty", name: doc.specialty } : undefined };
  applySeo({ title, description: desc, canonical, image: doc.photo_url || undefined, type: "profile",
    keywords, jsonLd: [organizationSchema, medWebPage, physician, ...(clinicLd ? [clinicLd] : []), faqLd, breadcrumbLd] });
};

const DoctorPublic = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  // Hydrate from the prerendered record so the first React render already
  // shows the real profile (and its SEO) instead of a spinner/not-found.
  const [doctor, setDoctor] = useState<any>(() => readPrerenderedDoctor(id));
  const [loading, setLoading] = useState(() => !readPrerenderedDoctor(id));
  const [fetchFailed, setFetchFailed] = useState(false);
  const [bioOpen, setBioOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const { user } = useAuth();
  const [confirmedWa, setConfirmedWa] = useState<string | null>(null);
  const [fav, setFav] = useState(() => { try { return !!id && localStorage.getItem(`fav-doctor-${id}`) === "1"; } catch { return false; } });

  useEffect(() => {
    if (!id) return;
    const prerendered = readPrerenderedDoctor(id);
    if (prerendered) {
      setDoctor(prerendered);
      setLoading(false);
      applyDoctorSeo(prerendered);
    } else {
      setDoctor((prev: any) => (prev && String(prev.id) === String(id) ? prev : null));
      setLoading(true);
    }
    setFetchFailed(false);
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", {
        body: { doctorId: id },
      });
      if (cancelled) return;
      const doc = !error ? (data as { doctor?: any })?.doctor : null;
      if (doc) {
        setDoctor(mergeDoctor(doc));
        analytics.doctorViewed({
          doctor_id: doc.id,
          doctor_name: doc.full_name,
          specialty: doc.specialty || undefined,
          value: doc.consultation_fee ? Number(doc.consultation_fee) : undefined,
        });
        const wanted = doctorPath(doc.id, doc.full_name);
        if (doc.full_name && location.pathname !== wanted) {
          navigate(`${wanted}${location.search}`, { replace: true });
        }
        applyDoctorSeo(doc);
      } else if (error && !prerendered) {
        // Transient failure, not proof the doctor is gone: no noindex.
        setFetchFailed(true);
      }
      // On error/empty with prerendered data, keep showing that profile.
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Privacy: doctor WhatsApp is visible only to a logged-in patient whose
  // appointment with this doctor is confirmed by the doctor.
  useEffect(() => {
    let cancelled = false;
    setConfirmedWa(null);
    if (!user || !id) return;
    (async () => {
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat || cancelled) return;
      const { data: appt } = await supabase.from("appointments").select("id")
        .eq("patient_id", pat.id).eq("doctor_id", id).eq("status", "confirmed")
        .limit(1).maybeSingle();
      if (!appt || cancelled) return;
      // RPC enforces confirmed-appointment access server-side once the
      // records-security migration is applied (whatsapp_phone is then not
      // directly selectable). Fall back to the direct read pre-migration.
      const { data: contact, error: rpcError } = await (supabase as any)
        .rpc("get_confirmed_doctor_contact", { _doctor_id: id });
      if (cancelled) return;
      const row = Array.isArray(contact) ? contact[0] : contact;
      if (!rpcError && row) {
        setConfirmedWa(waDigits(row.whatsapp_phone, row.profile_phone));
        return;
      }
      if (!rpcError) return; // RPC exists but no access / no contact row
      const { data: d } = await supabase.from("doctors").select("user_id, whatsapp_phone").eq("id", id).maybeSingle();
      if (!d || cancelled) return;
      let phone: string | null = null;
      if (d.user_id) {
        const { data: prof } = await supabase.from("profiles").select("phone").eq("user_id", d.user_id).maybeSingle();
        phone = (prof as any)?.phone ?? null;
      }
      if (!cancelled) setConfirmedWa(waDigits((d as any).whatsapp_phone, phone));
    })();
    return () => { cancelled = true; };
  }, [user, id]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!doctor && fetchFailed) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">Profile temporarily unavailable</h1>
          <p className="text-muted-foreground text-sm mb-6">Please try again in a moment.</p>
          <Button variant="hero" onClick={() => window.location.reload()}>Retry</Button>
        </Card>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <NoIndex /><h1 className="font-display text-2xl font-semibold mb-2">Doctor not found</h1>
          <p className="text-muted-foreground text-sm mb-6">
            This profile may be pending approval or no longer available.
          </p>
          <Link to="/"><Button variant="hero">Back to home</Button></Link>
        </Card>
      </div>
    );
  }

  const name = drName(doctor.profile?.full_name);
  const city = doctorSeo(doctor).city;
  const wa = confirmedWa;
  const inPerson = !!(doctor.address || doctor.clinic_map_url || doctor.clinic_visit_hours);
  const education = String(doctor.qualifications || "").split(/[,;]/).map((x: string) => x.trim()).filter(Boolean);
  const mapUrl = doctor.clinic_map_url || (doctor.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(doctor.address)}` : null);
  const tabs = [["overview","Overview"],["services","Services"],["timings","Timings"],["reviews","Reviews"],["faqs","FAQs"]] as const;
  const goTab = (t: string) => { setActiveTab(t); document.getElementById(t)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) { await navigator.share({ title: `${name} — InstantClinic`, url }); return; } throw new Error("no-share"); }
    catch { try { await navigator.clipboard.writeText(url); toast.success("Profile link copied"); } catch { toast.error("Could not copy link"); } }
  };
  const toggleFav = () => { const next = !fav; setFav(next); try { localStorage.setItem(`fav-doctor-${doctor.id}`, next ? "1" : "0"); } catch {} toast.success(next ? "Saved to favourites" : "Removed from favourites"); };
  const section = "rounded-3xl border border-emerald-100 bg-white p-5 shadow-[0_2px_16px_rgba(6,78,59,0.05)] scroll-mt-32";

  return (
    <main className="min-h-screen bg-[#f7fcf9] pb-44 md:pb-32">
      <div className="mx-auto w-full max-w-5xl px-3 sm:px-6">
        {/* Top bar like app image */}
        <div className="flex items-center justify-between py-4">
          <button onClick={() => navigate(-1)} aria-label="Go back" className="grid h-10 w-10 place-items-center rounded-full hover:bg-emerald-50"><ArrowLeft className="h-6 w-6" /></button>
          <Link to="/" className="flex items-center gap-2 font-display text-xl sm:text-2xl font-bold tracking-tight">
            <img src={logo} alt="InstantClinic logo" className="h-9 w-9 rounded-xl object-cover" /> InstantClinic
          </Link>
          <div className="flex items-center gap-1">
            <button onClick={toggleFav} aria-label="Save doctor" aria-pressed={fav} className="grid h-10 w-10 place-items-center rounded-full hover:bg-emerald-50"><Heart className={`h-6 w-6 ${fav ? "fill-red-500 text-red-500" : ""}`} /></button>
            <button onClick={share} aria-label="Share profile" className="grid h-10 w-10 place-items-center rounded-full hover:bg-emerald-50"><Share2 className="h-6 w-6" /></button>
          </div>
        </div>

        {/* Hero */}
        <div className="grid grid-cols-[128px_1fr] gap-4 sm:grid-cols-[220px_1fr] md:grid-cols-[280px_1fr] items-start">
          <div className="relative w-full">
            <div className="aspect-[4/5] overflow-hidden rounded-[2rem] bg-emerald-50">
              {doctor.photo_url
                ? <img src={doctor.photo_url} alt={name} className="h-full w-full object-cover" />
                : <div className="grid h-full place-items-center bg-gradient-hero text-primary-foreground"><Stethoscope className="h-12 w-12 sm:h-20 sm:w-20" /></div>}
            </div>
            {isVerifiedDoctor(doctor) && (
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-emerald-800 px-2 py-1 text-[10px] sm:text-xs font-semibold text-white shadow"><ShieldCheck className="h-4 w-4" /> Verified Doctor</span>
            )}
          </div>
          <div className="min-w-0 pt-1 text-left">
            <h1 className="font-display text-[26px] leading-tight sm:text-4xl lg:text-5xl font-bold tracking-tight">{name}{doctor.specialty ? <span className="sr-only"> — {doctor.specialty}</span> : null}</h1>
            {doctor.specialty && <span className="mt-3 inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-emerald-900">{doctor.specialty}</span>}
            {doctor.qualifications && <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">{doctor.qualifications}</p>}
            <div className="mt-4 flex flex-wrap justify-start gap-x-8 gap-y-3">
              {doctor.experience_years ? (
                <div className="flex items-center gap-2 text-left"><User className="h-6 w-6 text-emerald-800" /><div><div className="font-bold leading-none">{doctor.experience_years}+</div><div className="text-xs text-muted-foreground mt-1">Years Experience</div></div></div>
              ) : null}
              {isVerifiedDoctor(doctor) ? (
                <div className="flex items-center gap-2 text-left"><BadgeCheck className="h-6 w-6 text-emerald-800" /><div><div className="font-bold leading-none">Registration</div><div className="text-xs text-muted-foreground mt-1">Verified</div></div></div>
              ) : null}
              {city ? (
                <div className="flex items-center gap-2 text-left"><MapPin className="h-6 w-6 text-emerald-800" /><div><div className="font-bold leading-none">{city}</div><div className="text-xs text-muted-foreground mt-1">Practice City</div></div></div>
              ) : null}
            </div>
            <p className="sr-only">Book an online video or in-clinic consultation with {name}{doctor.specialty ? `, ${doctor.specialty}` : ""}{doctor.address ? ` in ${doctor.address}` : ""}. {isVerifiedDoctor(doctor) ? "Verified doctor on InstantClinic." : "Doctor on InstantClinic."}</p>
          </div>
        </div>

        {inPerson && doctor.address && (
          <div className="mt-5 flex items-start gap-3 rounded-3xl bg-emerald-50/80 p-4">
            <Building2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-800" />
            <div><div className="font-semibold">Clinic Visit Available</div><div className="text-sm text-muted-foreground">{doctor.address}</div></div>
          </div>
        )}

        {/* Tabs */}
        <div className="sticky top-0 z-30 -mx-3 sm:-mx-6 mt-5 bg-[#f7fcf9]/95 px-3 sm:px-6 py-2 backdrop-blur">
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Doctor profile sections">
            {tabs.map(([key,label]) => (
              <button key={key} role="tab" aria-selected={activeTab===key} onClick={() => goTab(key)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${activeTab===key ? "bg-emerald-800 text-white" : "bg-emerald-50 text-foreground/80 hover:bg-emerald-100"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section id="overview" className={`${section} lg:col-span-2`}>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold"><User className="h-5 w-5 text-emerald-800" /> About Doctor</h2>
            {scrubBioContacts(doctor.bio) ? (
              <>
                <p className={`mt-3 leading-relaxed text-foreground/85 ${bioOpen ? "" : "line-clamp-4"}`}>{scrubBioContacts(doctor.bio)}</p>
                {scrubBioContacts(doctor.bio).length > 280 && <button onClick={() => setBioOpen(!bioOpen)} className="mt-2 font-semibold text-emerald-800">{bioOpen ? "Read less" : "Read more"}</button>}
              </>
            ) : <p className="mt-3 text-muted-foreground">{name}{doctor.specialty ? ` is a ${doctor.specialty} doctor` : " is a doctor"} on InstantClinic. Book an online consultation to discuss your health concern.</p>}
          </section>

          <section id="services" className={`${section} lg:col-span-2`}>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Sparkles className="h-5 w-5 text-emerald-800" /> Areas of Expertise & Services</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {doctor.specialty && <div className="rounded-2xl bg-emerald-50 p-4 text-center"><Stethoscope className="mx-auto h-8 w-8 text-emerald-800" /><div className="mt-2 text-sm font-semibold">{doctor.specialty}</div></div>}
              <div className="rounded-2xl bg-emerald-50 p-4 text-center"><Video className="mx-auto h-8 w-8 text-emerald-800" /><div className="mt-2 text-sm font-semibold">Online Consultation</div></div>
              {inPerson && <div className="rounded-2xl bg-emerald-50 p-4 text-center"><Building2 className="mx-auto h-8 w-8 text-emerald-800" /><div className="mt-2 text-sm font-semibold">Clinic Visit</div></div>}
              {doctor.slot_minutes ? <div className="rounded-2xl bg-emerald-50 p-4 text-center"><Clock className="mx-auto h-8 w-8 text-emerald-800" /><div className="mt-2 text-sm font-semibold">{doctor.slot_minutes} min slots</div></div> : null}
            </div>
          </section>

          {(education.length > 0) && (
            <section className={section}>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold"><GraduationCap className="h-6 w-6 text-emerald-800" /> Education</h2>
              <ul className="mt-3 space-y-2">{education.map((e: string) => <li key={e} className="flex gap-2 text-[15px]"><span className="font-bold text-emerald-700">✓</span>{e}</li>)}</ul>
            </section>
          )}

          <section className={section}>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold"><BadgeCheck className="h-6 w-6 text-emerald-800" /> Registration</h2>
            {hasValidRegistrationNo(doctor.registration_no) ? (
              <>
                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 font-bold text-emerald-900"><ShieldCheck className="h-5 w-5" /> Reg. No. {doctor.registration_no}{doctor.registration_council ? ` — ${doctor.registration_council}` : ""}</span>
                {isVerifiedDoctor(doctor)
                  ? <p className="mt-3 text-[15px]">Registration verified{doctor.verified_at ? ` on ${new Date(doctor.verified_at).toLocaleDateString("en-IN")}` : ""}.</p>
                  : <p className="mt-3 text-[15px] text-muted-foreground">Registration details pending verification.</p>}
              </>
            ) : (
              <p className="mt-3 text-[15px] text-muted-foreground">Registration details pending verification.</p>
            )}
          </section>

          <section className={`${section} lg:col-span-2`}>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold"><IndianRupee className="h-6 w-6 text-emerald-800" /> Consultation</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div><div className="text-sm text-muted-foreground">Consultation Fee</div><div className="mt-1 text-3xl font-bold">₹ {Number(doctor.consultation_fee || 0).toLocaleString("en-IN")}</div></div>
              <div><div className="text-sm text-muted-foreground">Consultation Modes</div>
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium"><span className="flex items-center gap-1.5"><Video className="h-5 w-5 text-emerald-800" /> Online Consult</span>{inPerson && <span className="flex items-center gap-1.5"><Building2 className="h-5 w-5 text-emerald-800" /> Clinic Visit</span>}</div>
              </div>
            </div>
          </section>

          {inPerson && (
            <section id="timings" className={`${section} lg:col-span-2`}>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold"><MapPin className="h-6 w-6 text-emerald-800" /> Clinic Details (In-person Visit)</h2>
              {doctor.address && <p className="mt-3 leading-relaxed">{doctor.address}</p>}
              {doctor.clinic_visit_hours && <p className="mt-3 flex items-start gap-2"><CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" /><span><span className="font-semibold">Consultation Timings</span><br />{doctor.clinic_visit_hours}</span></p>}
              {mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm hover:bg-emerald-50"><MapPin className="h-4 w-4 text-emerald-800" /> View on Map</a>}
            </section>
          )}
          {!inPerson && <section id="timings" className={`${section} lg:col-span-2`}><h2 className="font-display text-xl font-bold">Timings</h2><p className="mt-2 text-muted-foreground">Online consultation slots are shown while booking.</p></section>}
        </div>

        {(doctor.instagram_url || doctor.facebook_url || doctor.youtube_url) && (
          <div className={`${section} mt-4`}>
            <h2 className="font-semibold">Follow {name}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {doctor.instagram_url && <a href={doctor.instagram_url} target="_blank" rel="noopener noreferrer nofollow"><Button variant="outline" size="sm" className="rounded-full"><ExternalLink className="w-4 h-4" /> Instagram</Button></a>}
              {doctor.facebook_url && <a href={doctor.facebook_url} target="_blank" rel="noopener noreferrer nofollow"><Button variant="outline" size="sm" className="rounded-full"><ExternalLink className="w-4 h-4" /> Facebook</Button></a>}
              {doctor.youtube_url && <a href={doctor.youtube_url} target="_blank" rel="noopener noreferrer nofollow"><Button variant="outline" size="sm" className="rounded-full"><ExternalLink className="w-4 h-4" /> YouTube</Button></a>}
            </div>
          </div>
        )}

        <div id="reviews" className="scroll-mt-32 [&>section]:mt-4 [&>section]:rounded-3xl [&>section]:border [&>section]:border-emerald-100 [&>section]:bg-white [&>section]:p-5">
          <DoctorReviews doctorId={doctor.id} doctorName={doctor.profile?.full_name ?? undefined} />
        </div>

        <section id="faqs" className={`${section} mt-4`} aria-labelledby="faq-heading">
          <div className="flex items-center gap-2"><HelpCircle className="h-5 w-5 text-emerald-800" /><h2 id="faq-heading" className="font-display text-xl font-bold">FAQs about {name}</h2></div>
          <Accordion type="single" collapsible className="mt-2 w-full">
            {buildFaqs(doctor).map((f, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left"><h3 className="text-sm font-medium">{f.q}</h3></AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-foreground/90">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <nav className="mt-6 flex flex-wrap gap-3 text-sm" aria-label="Related doctors">
          {doctor.specialty && <Link to={`/doctors/specialty/${slugifyFilter(doctor.specialty)}`} className="text-primary hover:underline">More {doctor.specialty} doctors</Link>}
          {city && <Link to={`/doctors/in/${slugifyFilter(city)}`} className="text-primary hover:underline">Doctors in {city}</Link>}
          <Link to="/doctors" className="text-primary hover:underline">All doctors</Link>
          <Link to="/online-consultation" className="text-primary hover:underline">Online consultation</Link>
        </nav>
        <DoctorRecruitCta className="mt-8" />
        <p className="mt-6 text-center text-xs text-muted-foreground">Sign in or sign up as a patient to book a video consultation.</p>
      </div>

      {/* Sticky action bar above mobile bottom nav */}
      <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 md:bottom-4">
        <div className="mx-auto flex max-w-3xl items-stretch gap-2 px-3 sm:px-6">
          {wa && (
            <a href={waLink(wa, `Hi ${name}, I'd like to book a consultation via InstantClinic.`)} target="_blank" rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2 py-3 text-[13px] sm:text-sm font-semibold shadow-lg">
              <MessageCircle className="h-5 w-5 shrink-0 text-emerald-700" /><span className="hidden sm:inline">Chat on WhatsApp</span><span className="sm:hidden">WhatsApp</span>
            </a>
          )}
          <Link to={`/patient/doctors?doctor=${doctor.id}`} className="flex-[1.4]">
            <span className="flex h-full items-center justify-center gap-2 rounded-full bg-emerald-800 px-3 py-3 text-[13px] sm:text-base font-bold text-white shadow-lg hover:bg-emerald-900"><Video className="h-5 w-5 shrink-0" /> Book Online Consult</span>
          </Link>
          {inPerson && (
            <Link to={`/patient/doctors?doctor=${doctor.id}&visit=clinic`} className="flex-1">
              <span className="flex h-full items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2 py-3 text-[13px] sm:text-sm font-semibold shadow-lg"><Building2 className="h-5 w-5 shrink-0 text-emerald-800" /><span className="hidden sm:inline">Book Clinic Visit</span><span className="sm:hidden">Clinic Visit</span></span>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
};

export default DoctorPublic;
