import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema, medicalWebPageSchema } from "@/lib/seoHelpers";
import { ENTITY_FACTS, GEO_FAQS, founderSchema } from "@/lib/geoContent";
import { faqSchema } from "@/lib/seoLanding";
import { Heart, Shield, Clock, Users, Stethoscope, Award, CheckCircle2, Sparkles } from "lucide-react";

const offerings = [
  { icon: Stethoscope, title: "Online video and audio consultations with doctors — registration details on profiles" },
  { icon: Clock, title: "Secure appointment booking and scheduling" },
  { icon: CheckCircle2, title: "Digital prescriptions (where legally applicable)" },
  { icon: Users, title: "Follow-up consultations" },
  { icon: Heart, title: "Specialist consultations across multiple medical disciplines" },
  { icon: Shield, title: "Privacy-focused and secure patient data management" },
];

const whyChoose = [
  "Healthcare professionals with registration details on their profiles (verified badge where registration is checked)",
  "Convenient consultations from home",
  "Reduced waiting time",
  "Affordable healthcare services",
  "Easy-to-use platform for patients and doctors",
  "Secure and confidential consultations",
  "Dedicated customer support",
];

const About = () => {
  useEffect(() => {
    applySeo({
      title: "About InstantClinic | Verified Online Doctors in India",
      description:
        "Founded by Dr. Prince Namdeo (MBBS), InstantClinic helps patients in India find doctors and book online or in-clinic appointments, as per each doctor’s slots.",
      canonical: `${SITE_URL}/about`,
      keywords: [
        "about InstantClinic",
        "InstantClinic mission",
        "telemedicine India",
        "online doctor consultation India",
        "Dr Prince Namdeo",
        "InstantClinic about us",
        "digital healthcare India",
        "verified doctors online",
      ],
      jsonLd: [
        organizationSchema,
        medicalWebPageSchema({
          name: "About InstantClinic",
          url: `${SITE_URL}/about`,
          description:
            "InstantClinic is a healthcare technology platform founded by Dr. Prince Namdeo (MBBS) to help patients discover doctors and request online or in-clinic appointments.",
          reviewedBy: { name: "Dr. Prince Namdeo", credentials: "MBBS" },
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "About", url: "/about" },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About InstantClinic",
          url: `${SITE_URL}/about`,
          mainEntity: {
            "@type": "Organization",
            name: "InstantClinic",
            url: SITE_URL,
            founder: founderSchema,
            description:
              "InstantClinic connects patients with doctors — registration details shown on profiles — for online consultations, prescriptions and follow-ups across India.",
          },
        },
        faqSchema(GEO_FAQS),
      ],
    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section aria-labelledby="about-heading" className="pt-32 pb-16 lg:pb-24 bg-gradient-soft">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-6">
            <Sparkles className="w-4 h-4" />
            About Us
          </div>
          <h1 id="about-heading" className="font-display text-4xl lg:text-6xl font-semibold tracking-tight mb-5">
            About InstantClinic
          </h1>
          <p className="text-xl lg:text-2xl text-primary font-medium mb-6">
            Healthcare access, made easier.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            InstantClinic is a trusted telemedicine platform founded by{" "}
            <span className="font-semibold text-foreground">Dr. Prince Namdeo (MBBS)</span> with a simple
            mission: to make quality healthcare accessible, affordable, and convenient for everyone. We connect
            patients with qualified doctors through secure online consultations, helping people receive
            expert medical advice without the need to travel or wait in long queues.
          </p>
          <p className="mt-5 text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            Whether you need a consultation for a common illness, a follow-up visit, a second opinion, or guidance for
            managing chronic conditions, InstantClinic brings healthcare to your fingertips.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-background">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <article className="p-8 lg:p-10 rounded-3xl border border-border bg-card shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary grid place-items-center mb-6">
                <Heart className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-semibold mb-4">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                To bridge the gap between patients and healthcare professionals by providing a secure, reliable, and
                technology-driven platform that delivers quality medical care anytime, anywhere.
              </p>
            </article>

            <article className="p-8 lg:p-10 rounded-3xl border border-border bg-card shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-accent/15 text-accent grid place-items-center mb-6">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-semibold mb-4">Our Vision</h2>
              <p className="text-muted-foreground leading-relaxed">
                To become India’s most trusted digital healthcare platform, empowering millions of patients with easy
                access to experienced doctors while enabling healthcare professionals to expand their practice through
                innovative telemedicine solutions.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="offerings-heading" className="py-16 lg:py-24 bg-muted/30">
        <div className="container">
          <div className="max-w-2xl mb-12">
            <span className="text-sm font-semibold text-primary uppercase tracking-widest">What we offer</span>
            <h2 id="offerings-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3">
              Comprehensive online healthcare services
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {offerings.map((o) => (
              <div
                key={o.title}
                className="flex items-start gap-4 p-6 rounded-2xl bg-card border border-border hover:shadow-soft transition-smooth"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                  <o.icon className="w-5 h-5" />
                </div>
                <p className="font-medium text-foreground/90 leading-relaxed">{o.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="why-heading" className="py-16 lg:py-24 bg-background">
        <div className="container">
          <div className="max-w-2xl mb-12">
            <span className="text-sm font-semibold text-primary uppercase tracking-widest">Why patients trust us</span>
            <h2 id="why-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mt-3">
              Why Choose InstantClinic?
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {whyChoose.map((item) => (
              <div key={item} className="flex items-start gap-3 p-5 rounded-xl bg-secondary/50">
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <p className="text-foreground/90 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="facts-heading" className="py-16 lg:py-24 bg-background">
        <div className="container max-w-3xl">
          <h2 id="facts-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mb-6">InstantClinic at a glance</h2>
          <p className="text-muted-foreground leading-relaxed">{ENTITY_FACTS.summary}</p>
          <ul className="mt-6 space-y-3 text-muted-foreground">
            <li><strong className="text-foreground">Founder:</strong> {ENTITY_FACTS.founder.name} ({ENTITY_FACTS.founder.credentials}) — {ENTITY_FACTS.founder.role}. <a className="text-primary hover:underline" href={ENTITY_FACTS.founder.profileUrl}>Doctor profile</a></li>
            <li><strong className="text-foreground">MSME Udyam:</strong> {ENTITY_FACTS.udyam}</li>
            <li><strong className="text-foreground">Contact:</strong> {ENTITY_FACTS.email}</li>
            <li><strong className="text-foreground">For patients:</strong> doctors with registration details on profiles, hospitals and diagnostic labs; fee shown before booking; secure in-site video consultation or in-clinic visit; Hindi and English.</li>
            <li><strong className="text-foreground">For doctors:</strong> free listing; doctors set their own fee.</li>
          </ul>
          <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight mt-12 mb-5">Common questions</h2>
          <div className="space-y-5">
            {GEO_FAQS.map((f) => (
              <div key={f.q}><h3 className="font-semibold">{f.q}</h3><p className="text-muted-foreground mt-1 leading-relaxed">{f.a}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-gradient-hero text-primary-foreground">
        <div className="container max-w-4xl text-center">
          <h2 className="font-display text-3xl lg:text-5xl font-semibold tracking-tight mb-6">Our Commitment</h2>
          <p className="text-lg lg:text-xl text-primary-foreground/90 leading-relaxed">
            At InstantClinic, patient safety, privacy, and quality of care are our highest priorities. We continuously
            work to create a seamless digital healthcare experience that combines medical expertise with modern
            technology, ensuring every patient receives compassionate and professional care.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-background">
        <div className="container max-w-3xl text-center">
          <p className="font-display text-2xl lg:text-4xl font-semibold tracking-tight">
            InstantClinic — Quality Healthcare, Just a Click Away.
          </p>
          <p className="mt-6 text-muted-foreground">
            Questions or support? Email us at{" "}
            <a href="mailto:instantclinic@instantclinic.online" className="text-primary font-medium hover:underline">
              instantclinic@instantclinic.online
            </a>
          </p>
          <div className="mt-8 inline-flex flex-col items-center gap-1 rounded-2xl border border-border bg-muted/40 px-6 py-4">
            <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">MSME Registered</span>
            <span className="font-medium">Reg. No. UDYAM-MP-40-0034929</span>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default About;
