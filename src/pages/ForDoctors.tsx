import { useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema, medicalWebPageSchema } from "@/lib/seoHelpers";
import {
  Stethoscope,
  IndianRupee,
  Video,
  FileText,
  ListOrdered,
  ShieldCheck,
  Search,
  CalendarClock,
  MessageSquare,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

const SIGNUP_URL = "/auth?role=doctor&redirect=%2Fonboarding%3Frole%3Ddoctor";

const benefits = [
  {
    icon: IndianRupee,
    title: "Free listing, no monthly subscription",
    body: "Create a verified profile and start receiving appointments without paying platform subscription fees.",
  },
  {
    icon: Video,
    title: "Video consults over WhatsApp",
    body: "Patients join your consultation through your registered WhatsApp number — no new app for them to learn.",
  },
  {
    icon: FileText,
    title: "Digital prescriptions as PDF",
    body: "Write a prescription in the dashboard and share a clean A4 PDF with the patient in one tap.",
  },
  {
    icon: ListOrdered,
    title: "Live token queue for clinic visits",
    body: "Patients track their token number in real time, so your waiting room stays calm and predictable.",
  },
  {
    icon: CalendarClock,
    title: "You control your slots and fees",
    body: "Set your own availability, consultation fee and visit types — online, offline or both.",
  },
  {
    icon: Search,
    title: "SEO pages that rank on your name",
    body: "Every approved doctor gets an indexable profile page built to surface when patients search your name.",
  },
];

const steps = [
  { title: "Create your account", body: "Sign up with email, Google or Apple and choose the doctor role." },
  { title: "Add your credentials", body: "Enter your registration number, qualifications, specialty, experience and clinic details." },
  { title: "Get verified by our team", body: "We review your medical registration details before your profile goes live." },
  { title: "Start consulting", body: "Publish your slots and fees, then receive online and in-clinic bookings." },
];

const faqs = [
  {
    q: "Is it free for doctors to join Instant Clinic?",
    a: "Yes. Creating a profile and listing your practice on Instant Clinic is free. There is no monthly subscription to receive appointments.",
  },
  {
    q: "What documents do I need to register as a doctor?",
    a: "You need your medical registration (MCI/NMC or State Medical Council) number, your qualification details, specialty, years of experience and clinic or hospital address.",
  },
  {
    q: "How long does doctor verification take?",
    a: "Our team reviews new doctor profiles manually. Most profiles are reviewed within 24 to 48 working hours, and you are redirected to your dashboard as soon as approval is done.",
  },
  {
    q: "Can I set my own consultation fee?",
    a: "Yes. You decide your online and in-clinic consultation fee, your available time slots and whether you accept video consultations, clinic visits or both.",
  },
  {
    q: "How do patients join the video consultation?",
    a: "Video consultations run through your registered WhatsApp number using a secure call link, so patients do not need to install any extra software.",
  },
  {
    q: "Can a hospital or clinic add doctors on their behalf?",
    a: "Yes. Hospitals and clinics can register separately, add their doctors for admin approval, and manage those doctors' schedules and appointments from one dashboard.",
  },
];

const ForDoctors = () => {
  useEffect(() => {
    applySeo({
      title: "For Doctors | Free Online Doctor Listing in India",
      description:
        "Join Instant Clinic free as a verified doctor in India. Get online bookings, WhatsApp video consults, PDF prescriptions and a live clinic token queue.",
      canonical: `${SITE_URL}/for-doctors`,
      keywords: [
        "register as doctor online India",
        "free doctor listing India",
        "online consultation platform for doctors",
        "doctor appointment software India",
        "telemedicine platform for doctors",
        "practo alternative for doctors",
        "list my clinic online",
        "grow medical practice online India",
      ],
      jsonLd: [
        organizationSchema,
        medicalWebPageSchema({
          name: "For Doctors — Join Instant Clinic",
          url: `${SITE_URL}/for-doctors`,
          description:
            "Information for doctors in India about joining Instant Clinic: free listing, online and offline appointments, WhatsApp video consults and digital prescriptions.",
          reviewedBy: { name: "Dr. Prince Namdeo", credentials: "MBBS" },
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "For doctors", url: "/for-doctors" },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
        {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "How to register as a doctor on Instant Clinic",
          step: steps.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.title,
            text: s.body,
            url: `${SITE_URL}/for-doctors#how-to-join`,
          })),
        },
      ],
    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section aria-labelledby="for-doctors-heading" className="pt-32 pb-16 lg:pb-20 bg-gradient-soft">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-6">
            <Sparkles className="w-4 h-4" />
            For doctors
          </div>
          <h1 id="for-doctors-heading" className="font-display text-3xl sm:text-4xl lg:text-6xl font-semibold tracking-tight mb-5">
            Grow your practice online — free doctor listing in India
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            Instant Clinic gives verified doctors a free, SEO-optimised profile, online and in-clinic appointment
            booking, WhatsApp video consultations, PDF prescriptions and a real-time token queue — with no monthly
            subscription.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={SIGNUP_URL}>
              <Button variant="hero" size="lg" className="rounded-full px-7 w-full sm:w-auto">
                <Stethoscope className="w-5 h-5" /> Register as a doctor
              </Button>
            </Link>
            <Link to="/hospital">
              <Button variant="outline" size="lg" className="rounded-full px-7 w-full sm:w-auto">
                Register as hospital or clinic
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Free to join · Verification in 24–48 working hours</p>
        </div>
      </section>

      <section aria-labelledby="benefits-heading" className="py-16 lg:py-24">
        <div className="container">
          <h2 id="benefits-heading" className="font-display text-2xl lg:text-4xl font-semibold tracking-tight text-center mb-12">
            Why doctors choose Instant Clinic
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b) => (
              <article key={b.title} className="p-7 rounded-3xl border border-border bg-card shadow-soft">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary grid place-items-center mb-5">
                  <b.icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-semibold mb-2">{b.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{b.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-to-join" aria-labelledby="how-heading" className="py-16 lg:py-24 bg-muted/30">
        <div className="container max-w-4xl">
          <h2 id="how-heading" className="font-display text-2xl lg:text-4xl font-semibold tracking-tight text-center mb-12">
            How to register as a doctor in 4 steps
          </h2>
          <ol className="space-y-5">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-5 p-6 rounded-2xl bg-card border border-border">
                <div className="shrink-0 w-10 h-10 rounded-full bg-primary text-primary-foreground grid place-items-center font-semibold">
                  {i + 1}
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{s.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="text-center mt-10">
            <Link to={SIGNUP_URL}>
              <Button variant="hero" size="lg" className="rounded-full px-7">
                Start your free registration
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="py-16 lg:py-24">
        <div className="container max-w-4xl">
          <h2 id="tools-heading" className="font-display text-2xl lg:text-4xl font-semibold tracking-tight text-center mb-10">
            Everything you need to run consultations
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: CalendarClock, text: "Slot-based online and offline appointment booking" },
              { icon: MessageSquare, text: "In-app chat with patients and unread message alerts" },
              { icon: Video, text: "One-tap WhatsApp video call links for each appointment" },
              { icon: FileText, text: "Prescription writer with shareable PDF download" },
              { icon: ListOrdered, text: "Live token queue for walk-in clinic patients" },
              { icon: ShieldCheck, text: "Verified badge with registration number and experience" },
            ].map((f) => (
              <li key={f.text} className="flex items-start gap-3 p-5 rounded-2xl border border-border bg-card">
                <f.icon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm text-muted-foreground leading-relaxed">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="py-16 lg:py-24 bg-muted/30">
        <div className="container max-w-3xl">
          <h2 id="faq-heading" className="font-display text-2xl lg:text-4xl font-semibold tracking-tight text-center mb-10">
            Doctor registration FAQs
          </h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <article key={f.q} className="p-6 rounded-2xl bg-card border border-border">
                <h3 className="font-semibold mb-2 flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  {f.q}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.a}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="cta-heading" className="py-16 lg:py-24">
        <div className="container max-w-3xl text-center">
          <h2 id="cta-heading" className="font-display text-2xl lg:text-4xl font-semibold tracking-tight mb-4">
            Ready to see patients on Instant Clinic?
          </h2>
          <p className="text-muted-foreground mb-8">
            Register free, get verified, and start accepting online and in-clinic appointments from patients across
            India.
          </p>
          <Link to={SIGNUP_URL}>
            <Button variant="hero" size="lg" className="rounded-full px-8">
              <Stethoscope className="w-5 h-5" /> Register as a doctor
            </Button>
          </Link>
          <p className="mt-6 text-sm text-muted-foreground">
            Questions? Email us at{" "}
            <a className="text-primary underline" href="mailto:drprince@instantclinic.online">
              drprince@instantclinic.online
            </a>
          </p>
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default ForDoctors;
