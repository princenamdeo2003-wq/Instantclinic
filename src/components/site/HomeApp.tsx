import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Briefcase,
  CalendarCheck,
  FilePlus2,
  FlaskConical,
  HeartPulse,
  LayoutGrid,
  Mic,
  Search,
  ShieldPlus,
  Sparkles,
  Stethoscope,
  UserRoundSearch,
  Video,
  Wind,
  Ear,
  Activity,
  Building2,
  Hospital,
  UserPlus,
  MapPin,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FolderHeart,
  Headset,
  Pill,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { drName } from "@/lib/doctorName";
import { doctorPath } from "@/lib/doctorSlug";
import { isLabDoctor } from "@/lib/labSeo";

type HospitalRow = {
  id: string;
  name: string;
  kind: string;
  city: string | null;
  logo_url: string | null;
};

type DoctorRow = {
  id: string;
  full_name?: string | null;
  specialty: string | null;
  qualifications: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  mci_verified?: boolean | null;
};

const QUICK_TILES = [
  { label: "Consult Online", href: "/online-consultation", icon: Video },
  { label: "Book Appointment", href: "/doctors", icon: CalendarCheck },
  { label: "Book Lab Test", href: "/labs", icon: FlaskConical },
  { label: "Digital Prescription", href: "/patient/prescriptions", icon: FilePlus2 },
  { label: "Health Records", href: "/patient/records", icon: ShieldPlus },
];

// Only specialties with real listed doctors, so every tile lands on results.
const SPECIALITIES = [
  { label: "General Physician", href: "/doctors/specialty/general-physician", icon: HeartPulse, bg: "bg-emerald-50 text-emerald-600" },
  { label: "Endocrinology", href: "/doctors/specialty/endocrinology", icon: Activity, bg: "bg-teal-50 text-teal-600" },
  { label: "Internal Medicine", href: "/doctors/specialty/internal-medicine", icon: Stethoscope, bg: "bg-rose-50 text-rose-500" },
  { label: "Pulmonology", href: "/doctors/specialty/pulmonologist", icon: Wind, bg: "bg-sky-50 text-sky-600" },
  { label: "ENT", href: "/doctors/specialty/ent", icon: Ear, bg: "bg-pink-50 text-pink-500" },
  { label: "More", href: "/doctors", icon: LayoutGrid, bg: "bg-emerald-50 text-emerald-600" },
];

const CARD_BG = ["bg-emerald-50", "bg-violet-50", "bg-amber-50", "bg-rose-50", "bg-sky-50", "bg-teal-50"];

const initials = (name: string) =>
  name.replace(/^dr\.?\s+/i, "").split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "Dr";

const HomeApp = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [doctorsLoaded, setDoctorsLoaded] = useState(false);
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [hospitalsLoaded, setHospitalsLoaded] = useState(false);
  const [nextAppt, setNextAppt] = useState<{ id: string; scheduled_at: string; mode: string | null; doctorName: string; specialty: string | null; photo: string | null } | null>(null);

  const firstName = (() => {
    const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
    const raw = (meta.full_name || meta.name || "") as string;
    return raw.trim().split(/\s+/)[0] || "";
  })();

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.functions.invoke("public-doctors", { body: { limit: 24 } });
      if (error) { setDoctorsLoaded(true); return; }
      const list = ((data as { doctors?: DoctorRow[] })?.doctors ?? []).filter((d) => !isLabDoctor(d as never));
      // Founder first, then the rest as returned.
      list.sort((a, b) => Number(/prince namdeo/i.test(b.full_name ?? "")) - Number(/prince namdeo/i.test(a.full_name ?? "")));
      setDoctors(list.slice(0, 10));
      setDoctorsLoaded(true);
    })();
    (async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("id, name, kind, city, logo_url")
        .eq("status", "approved")
        .neq("kind", "lab")
        .order("created_at", { ascending: false })
        .limit(10);
      setHospitals((data ?? []) as HospitalRow[]);
      setHospitalsLoaded(true);
    })();
  }, []);

  // Real next confirmed appointment for the logged-in patient only.
  useEffect(() => {
    if (!user) { setNextAppt(null); return; }
    (async () => {
      const { data: pat } = await supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle();
      if (!pat) return;
      const { data: appts } = await supabase
        .from("appointments")
        .select("id, scheduled_at, visit_type, doctor_id")
        .eq("patient_id", pat.id)
        .eq("status", "confirmed")
        .gte("scheduled_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(1);
      const a = appts?.[0];
      if (!a) return;
      const { data: doc } = await supabase.from("doctors").select("specialty, photo_url, user_id").eq("id", a.doctor_id).maybeSingle();
      let name = "Your doctor";
      if (doc?.user_id) {
        const { data: prof } = await supabase.from("profiles").select("full_name").eq("user_id", doc.user_id).maybeSingle();
        if (prof?.full_name) name = drName(prof.full_name);
      }
      setNextAppt({ id: a.id, scheduled_at: a.scheduled_at, mode: a.visit_type, doctorName: name, specialty: doc?.specialty ?? null, photo: doc?.photo_url ?? null });
    })();
  }, [user]);

  const apptWhen = nextAppt ? new Date(nextAppt.scheduled_at) : null;
  const apptLabel = apptWhen
    ? `${apptWhen.toDateString() === new Date().toDateString() ? "Today" : apptWhen.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, ${apptWhen.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
    : "";

  return (
    <section className="bg-background pt-24 md:pt-28" aria-label="InstantClinic home">
      <div className="container max-w-5xl px-4">
        {/* Greeting */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/70 px-5 py-6 sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 rounded-full bg-emerald-200/40" aria-hidden="true" />
          <Stethoscope className="pointer-events-none absolute right-5 top-1/2 hidden h-24 w-24 -translate-y-1/2 text-emerald-600/25 sm:block" aria-hidden="true" />
          <h1 className="relative font-display text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="text-emerald-700">Namaste{firstName ? "," : ""}</span>
            {firstName ? <> {firstName}</> : null} <span aria-hidden="true">👋</span>
            <span className="sr-only"> — Online Doctor Consultation in India on InstantClinic</span>
          </h1>
          <p className="relative mt-2 max-w-md text-base text-foreground/80 sm:text-lg">
            How can we help you today?
          </p>
        </div>

        {/* Search */}
        <form
          className="relative z-10 mx-1 -mt-0 mt-4 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1 shadow-soft focus-within:ring-2 focus-within:ring-primary/40"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(query.trim() ? `/doctors?q=${encodeURIComponent(query.trim())}` : "/doctors");
          }}
          role="search"
        >
          <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search doctors, specialties, symptoms..."
            aria-label="Search doctors, speciality, tests"
            className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <Link to="/doctors" aria-label="Search doctors" className="shrink-0 rounded-full p-2 text-muted-foreground hover:text-primary">
            <Mic className="h-5 w-5" />
          </Link>
        </form>

        {/* Quick tiles */}
        <nav aria-label="Quick actions" className="mt-6 grid grid-cols-5 gap-2 sm:gap-4">
          {QUICK_TILES.map((t) => (
            <Link key={t.label} to={t.href} className="group flex flex-col items-center gap-2 text-center">
              <span className="flex h-14 w-full max-w-20 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-100 sm:h-16">
                <t.icon className="h-7 w-7" strokeWidth={1.7} />
              </span>
              <span className="text-[11px] font-medium leading-tight sm:text-sm">{t.label}</span>
            </Link>
          ))}
        </nav>

        {/* Your next appointment — real confirmed booking only */}
        {nextAppt && (
          <div className="mt-6 rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold sm:text-lg">
              <CalendarClock className="h-5 w-5 text-emerald-700" /> Your next appointment
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {nextAppt.photo ? (
                <img src={nextAppt.photo} alt={nextAppt.doctorName} className="h-16 w-16 rounded-2xl object-cover object-top" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white font-display text-xl font-bold text-emerald-700">{initials(nextAppt.doctorName)}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-bold">{nextAppt.doctorName}</p>
                {nextAppt.specialty && <p className="text-sm text-muted-foreground">{nextAppt.specialty}</p>}
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium">
                  {apptLabel}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                  </span>
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-2">
                <Link to={nextAppt.mode === "clinic" || nextAppt.mode === "in_person" ? "/patient" : `/consult/${nextAppt.id}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 font-display text-sm font-bold text-white transition hover:bg-emerald-800">
                  <Video className="h-5 w-5" /> Join Consultation
                </Link>
                <Link to="/patient" className="text-center text-sm font-semibold text-emerald-800 hover:underline">View details &gt;</Link>
              </div>
            </div>
          </div>
        )}

        {/* Verified doctors */}
        <div className="mt-8 rounded-3xl border border-border/60 bg-card p-4 shadow-soft sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold tracking-tight sm:text-2xl">
              Our Verified Doctors on <span className="text-emerald-700">InstantClinic</span>
            </h2>
            <Link to="/doctors" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
              See More <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {doctors.length === 0 && doctorsLoaded ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              <Link to="/doctors" className="font-semibold text-emerald-700 hover:underline">Browse verified doctors</Link> by specialty and city.
            </p>
          ) : doctors.length === 0 ? (
            <div className="flex gap-3 overflow-hidden" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-52 w-36 shrink-0 animate-pulse rounded-2xl bg-muted sm:w-44" />
              ))}
            </div>
          ) : (
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {doctors.map((d, i) => (
                <Link
                  key={d.id}
                  to={doctorPath(d.id, d.full_name)}
                  className="w-36 shrink-0 snap-start rounded-2xl border border-border/50 bg-background p-2.5 text-center shadow-sm transition hover:shadow-md sm:w-44"
                >
                  <span className={`relative block overflow-hidden rounded-xl ${CARD_BG[i % CARD_BG.length]}`}>
                    {d.photo_url ? (
                      <img
                        src={d.photo_url}
                        alt={`Profile photo of ${drName(d.full_name ?? "doctor")}${d.specialty ? `, ${d.specialty}` : ""} on InstantClinic`}
                        loading={i < 2 ? "eager" : "lazy"}
                        fetchPriority={i === 0 ? "high" : "auto"}
                        decoding="async"
                        width={160}
                        height={120}
                        className="aspect-[4/3] w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex aspect-[4/3] w-full items-center justify-center font-display text-3xl font-bold text-emerald-700/70">
                        {initials(d.full_name ?? "Doctor")}
                      </span>
                    )}
                    {d.mci_verified && (
                      <BadgeCheck className="absolute right-1.5 top-1.5 h-5 w-5 rounded-full bg-white text-emerald-600" aria-label="Verified doctor" />
                    )}
                  </span>
                  <span className="mt-2 block truncate text-sm font-bold">{drName(d.full_name ?? "Verified doctor")}</span>
                  {d.qualifications && <span className="block truncate text-[11px] text-muted-foreground">{d.qualifications}</span>}
                  {d.specialty && (
                    <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {d.specialty}
                    </span>
                  )}
                  {d.consultation_fee != null && d.consultation_fee > 0 && (
                    <span className="mt-1 block text-[11px] font-medium text-muted-foreground">
                      Fee ₹{Number(d.consultation_fee).toLocaleString("en-IN")}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Browse by speciality */}
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight sm:text-2xl">Browse by Speciality</h2>
            <Link to="/doctors" className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-6 gap-2 sm:gap-4">
            {SPECIALITIES.map((s) => (
              <Link key={s.label} to={s.href} className="group flex flex-col items-center gap-2 text-center">
                <span className={`flex h-12 w-full max-w-20 items-center justify-center rounded-2xl transition group-hover:brightness-95 sm:h-14 ${s.bg}`}>
                  <s.icon className="h-6 w-6" strokeWidth={1.7} />
                </span>
                <span className="text-[10px] font-medium leading-tight sm:text-xs">{s.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Labs + AI */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
          <Link to="/labs" className="relative flex flex-col gap-3 rounded-3xl bg-rose-50 sm:flex-row sm:items-center p-4 transition hover:brightness-[0.98] sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-rose-500">
              <FlaskConical className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-base font-bold leading-tight sm:text-lg">Book Lab Tests</span>
              <span className="block text-xs text-muted-foreground sm:text-sm">Find diagnostic labs near you</span>
            </span>
            <ArrowRight className="absolute right-4 top-4 h-5 w-5 shrink-0 text-rose-400 sm:static sm:ml-auto" />
          </Link>
          <Link to="/health-assistant" className="relative flex flex-col gap-3 rounded-3xl bg-indigo-50 sm:flex-row sm:items-center p-4 transition hover:brightness-[0.98] sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-base font-bold leading-tight sm:text-lg">AI Symptom Checker</span>
              <span className="block text-xs text-muted-foreground sm:text-sm">Check probable causes for your symptoms</span>
            </span>
            <ArrowRight className="absolute right-4 top-4 h-5 w-5 shrink-0 text-indigo-400 sm:static sm:ml-auto" />
          </Link>
        </div>

        {/* Your health at a glance */}
        <div className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold tracking-tight sm:text-2xl">
            <FolderHeart className="h-6 w-6 text-emerald-700" /> Your health at a glance
          </h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              { label: "Prescriptions", href: "/patient/prescriptions", icon: Pill, bg: "bg-sky-50 text-sky-700" },
              { label: "Lab Reports", href: "/patient/records", icon: FlaskConical, bg: "bg-rose-50 text-rose-600" },
              { label: "Appointments", href: "/patient", icon: ClipboardList, bg: "bg-violet-50 text-violet-700" },
            ].map((h) => (
              <Link key={h.label} to={h.href} className={`rounded-3xl p-4 transition hover:brightness-[0.98] sm:p-5 ${h.bg}`}>
                <h.icon className="h-7 w-7" strokeWidth={1.7} />
                <span className="mt-2 block font-display text-sm font-bold leading-tight text-foreground sm:text-base">{h.label}</span>
                <span className="mt-0.5 block text-xs font-medium text-muted-foreground">View records &gt;</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Care team help */}
        <div className="mt-6 flex flex-col gap-4 rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 shadow-soft sm:flex-row sm:items-center sm:p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700">
            <Headset className="h-8 w-8" strokeWidth={1.6} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold sm:text-lg">Need help choosing a doctor?</h2>
            <p className="text-sm text-muted-foreground">Our care team can help you find the right specialist for your concern.</p>
          </div>
          <a href="mailto:instantclinic@instantclinic.online?subject=Help%20choosing%20a%20doctor%20on%20InstantClinic" className="shrink-0 rounded-full border border-emerald-700 bg-white px-5 py-2.5 text-center font-display text-sm font-bold text-emerald-800 transition hover:bg-emerald-700 hover:text-white">
            Talk to our care team &gt;
          </a>
        </div>

        {/* Registered hospitals */}
        <div className="mt-8 rounded-3xl border border-border/60 bg-card p-4 shadow-soft sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold tracking-tight sm:text-2xl">
              Our Registered Hospitals on <span className="text-emerald-700">InstantClinic</span>
            </h2>
          </div>
          {hospitals.length === 0 && hospitalsLoaded ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Hospitals and clinics registered on InstantClinic will appear here.{" "}
              <Link to="/hospital?kind=hospital" className="font-semibold text-emerald-700 hover:underline">Register your hospital</Link>
            </p>
          ) : hospitals.length === 0 ? (
            <div className="flex gap-3 overflow-hidden" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-44 w-36 shrink-0 animate-pulse rounded-2xl bg-muted sm:w-44" />
              ))}
            </div>
          ) : (
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {hospitals.map((h, i) => (
                <Link
                  key={h.id}
                  to={`/h/${h.id}`}
                  className="w-36 shrink-0 snap-start rounded-2xl border border-border/50 bg-background p-2.5 text-center shadow-sm transition hover:shadow-md sm:w-44"
                >
                  <span className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl ${CARD_BG[i % CARD_BG.length]}`}>
                    {h.logo_url ? (
                      <img src={h.logo_url} alt={`${h.name} logo on InstantClinic`} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex flex-col items-center gap-1 text-emerald-700/70">
                        <Hospital className="h-10 w-10" strokeWidth={1.5} />
                        <span className="font-display text-lg font-bold">{initials(h.name)}</span>
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block text-sm font-bold leading-tight line-clamp-2">{h.name}</span>
                  <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                    {h.kind}
                  </span>
                  {h.city && (
                    <span className="mt-1 flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {h.city}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Register grid */}
        <div className="mt-8 pb-4">
          <h2 className="mb-3 font-display text-lg font-bold tracking-tight sm:text-2xl">Register on InstantClinic</h2>
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {[
              { label: "Register as Doctor", href: "/for-doctors", icon: UserPlus },
              { label: "Register Clinic", href: "/hospital?kind=clinic", icon: Building2 },
              { label: "Register Hospital", href: "/hospital?kind=hospital", icon: Hospital },
              { label: "Register Lab", href: "/hospital?kind=lab", icon: FlaskConical },
            ].map((r) => (
              <Link key={r.label} to={r.href} className="group flex flex-col items-center gap-2 text-center">
                <span className="flex h-14 w-full max-w-24 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-100 sm:h-16">
                  <r.icon className="h-7 w-7" strokeWidth={1.7} />
                </span>
                <span className="text-[11px] font-medium leading-tight sm:text-sm">{r.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Quick access */}
        <div className="mt-8 pb-4">
          <h2 className="mb-3 font-display text-lg font-bold tracking-tight sm:text-2xl">Quick Access</h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              { label: "Find Doctors", href: "/doctors", icon: UserRoundSearch },
              { label: "Health Articles", href: "/blog", icon: BookOpen },
              { label: "Government Jobs", href: "/jobs", icon: Briefcase },
            ].map((q) => (
              <Link
                key={q.label}
                to={q.href}
                className="flex items-center justify-center gap-2 rounded-full bg-emerald-50 px-2 py-3 text-center text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 sm:text-sm"
              >
                <q.icon className="h-4 w-4 shrink-0 text-emerald-700" />
                {q.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeApp;
