import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema, webPageSchema } from "@/lib/seoHelpers";
import { Shield } from "lucide-react";

const sections = [
  {
    title: "1. Introduction",
    content:
      "InstantClinic (\"we\", \"us\", or \"our\") operates the telemedicine platform at instantclinic.online. This Privacy Policy explains how we collect, use, store, and protect your personal and health information when you use our website, mobile applications, and related services. This page is maintained by the InstantClinic team to answer common privacy questions about the platform. It is not a certification or legal opinion from any third party.",
  },
  {
    title: "2. Information We Collect",
    bullets: [
      "Account information: name, email address, phone number, date of birth, gender, and login credentials.",
      "Health information: symptoms, medical history, prescriptions, uploaded records, and consultation notes shared with doctors.",
      "Appointment and payment data: booking history, consultation fees, and transaction identifiers.",
      "Technical data: IP address, browser type, device information, and cookies for security and analytics.",
    ],
  },
  {
    title: "3. How We Use Your Information",
    bullets: [
      "To provide and manage telemedicine consultations, appointments, and prescriptions.",
      "To verify doctor credentials and match patients with qualified healthcare professionals.",
      "To process payments, send booking confirmations, and provide customer support.",
      "To improve platform security, detect fraud, and comply with legal obligations.",
    ],
  },
  {
    title: "4. Information Sharing",
    content:
      "We do not sell your personal information. We share information only with the healthcare professionals involved in your care, service providers who help us operate the platform (hosting, payment processing, analytics), and authorities when required by law or to protect our rights and safety.",
  },
  {
    title: "5. Data Security",
    content:
      "We implement reasonable technical and organizational safeguards to protect your data, including encrypted storage, access controls, and secure authentication. However, no internet-based system can guarantee absolute security. Users also share responsibility for keeping their account credentials safe.",
  },
  {
    title: "6. Cookies and Tracking",
    content:
      "We use cookies and similar technologies to operate the platform, remember your preferences, and understand how visitors use our services. You can manage cookie settings through your browser. Analytics cookies may be disabled without affecting core functionality.",
  },
  {
    title: "7. Your Rights and Choices",
    bullets: [
      "Access, update, or delete your profile information through your account settings.",
      "Request a copy of your consultation records where permitted by law.",
      "Withdraw consent for future consultations and optional communications, or delete your account, via the Grievance page (instantclinic.online/grievance, category: Withdraw my consent) or by emailing instantclinic@instantclinic.online. Withdrawal does not affect care already provided; records may be retained where required by law.",
      "Lodge a complaint with a data protection authority if you believe your rights have been violated.",
    ],
  },
  {
    title: "8. Children's Privacy",
    content:
      "InstantClinic is intended for users 18 years of age or older, or for minors using the platform under the supervision of a parent or legal guardian. We do not knowingly collect personal information from children without appropriate consent.",
  },
  {
    title: "9. Data Retention",
    content:
      "We keep your information for as long as necessary to provide services, comply with legal obligations, resolve disputes, and enforce our agreements. Medical records may be retained for periods required by applicable healthcare regulations.",
  },
  {
    title: "10. Changes to This Policy",
    content:
      "We may update this Privacy Policy from time to time. Changes will be posted on this page with a revised effective date. Continued use of the platform after changes become effective constitutes acceptance of the updated policy.",
  },
  {
    title: "11. Contact Us",
    content:
      "For questions about this Privacy Policy or to exercise your privacy rights, email us at instantclinic@instantclinic.online.",
  },
  {
    title: "12. Consent, Recording & Marketing",
    bullets: [
      "We record your consent before booking and before a video consultation (teleconsultation consent, privacy/data consent, and a declaration that the patient is 18 or older or that a parent/legal guardian is consenting), together with the consent version and time. We do not collect your IP address for consent records.",
      "Video consultations are not recorded by default.",
      "Marketing messages (health tips, offers, updates) are sent only if you separately opt in; marketing opt-in is never required to book, and you can opt out at any time.",
      "You may withdraw consent at any time via the Grievance page (instantclinic.online/grievance) or by emailing instantclinic@instantclinic.online.",
    ],
  },
  {
    title: "13. Grievances",
    content:
      "For privacy complaints or any other grievance (clinical safety, billing, doctor conduct, technical problems), use our Grievance page at instantclinic.online/grievance or email instantclinic@instantclinic.online. We acknowledge grievances within 48 hours and aim to resolve them within 30 days.",
  },
];

const Privacy = () => {
  useEffect(() => {
    applySeo({
      title: "Privacy Policy | How We Protect Your Health Data | InstantClinic",
      description:
        "How InstantClinic collects, uses, encrypts and protects your personal and medical data across video consultations, prescriptions and account records — India-compliant telemedicine privacy.",
      canonical: `${SITE_URL}/privacy`,
      image: `${SITE_URL}/og-image.jpg`,
      keywords: [
        "InstantClinic privacy policy",
        "telemedicine privacy",
        "online doctor consultation privacy",
        "patient data protection",
        "health information privacy India",
        "InstantClinic data security",
      ],
      jsonLd: [
        organizationSchema,
        webPageSchema({
          name: "Privacy Policy | InstantClinic",
          url: `${SITE_URL}/privacy`,
          description:
            "Read the InstantClinic Privacy Policy to learn how we collect, use, secure, and protect your personal and health information on our telemedicine platform.",
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Privacy Policy", url: "/privacy" },
        ]),
      ],
    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section aria-labelledby="privacy-heading" className="pt-32 pb-12 lg:pb-16 bg-gradient-soft">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-6">
            <Shield className="w-4 h-4" />
            Privacy
          </div>
          <h1 id="privacy-heading" className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            Privacy Policy
          </h1>
          <p className="text-muted-foreground">Effective Date: December 25, 2026</p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-background">
        <div className="container max-w-3xl">
          <p className="text-lg text-muted-foreground leading-relaxed mb-10">
            Your privacy is important to us. This Privacy Policy describes how InstantClinic handles personal and health
            information when you use our telemedicine platform.
          </p>

          <div className="space-y-10">
            {sections.map((s) => (
              <article key={s.title} className="scroll-mt-28">
                <h2 className="font-display text-xl lg:text-2xl font-semibold mb-3">{s.title}</h2>
                {s.content && <p className="text-muted-foreground leading-relaxed">{s.content}</p>}
                {s.bullets && (
                  <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
                    {s.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default Privacy;
