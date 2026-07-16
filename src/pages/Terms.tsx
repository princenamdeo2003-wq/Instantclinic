import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { useEffect } from "react";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema, webPageSchema } from "@/lib/seoHelpers";
import { FileText } from "lucide-react";

const sections = [
  {
    title: "1. About InstantClinic",
    content:
      "InstantClinic is a telemedicine platform that connects patients with licensed and verified healthcare professionals for online medical consultations. InstantClinic provides technology services and does not itself provide medical treatment.",
  },
  {
    title: "2. Eligibility",
    content:
      "Users must be at least 18 years of age or use the platform under the supervision of a parent or legal guardian. By using the platform, you confirm that the information you provide is accurate and complete.",
  },
  {
    title: "3. Medical Disclaimer",
    bullets: [
      "Online consultations are intended for non-emergency medical advice.",
      "In case of a medical emergency, call your local emergency services or visit the nearest hospital immediately.",
      "Doctors are solely responsible for their medical opinions, diagnoses, prescriptions, and treatment recommendations.",
      "InstantClinic is not responsible for the medical decisions made by independent healthcare professionals.",
    ],
  },
  {
    title: "4. User Responsibilities",
    intro: "You agree to:",
    bullets: [
      "Provide accurate and complete medical and personal information.",
      "Keep your account credentials secure.",
      "Use the platform only for lawful purposes.",
      "Not misuse, disrupt, or attempt to gain unauthorized access to the platform.",
    ],
  },
  {
    title: "5. Doctor Responsibilities",
    intro: "Healthcare professionals using InstantClinic agree to:",
    bullets: [
      "Hold all required licenses and registrations under applicable laws.",
      "Maintain professional standards and ethical medical practice.",
      "Provide accurate profile information.",
      "Comply with all applicable telemedicine regulations.",
    ],
  },
  {
    title: "6. Appointments & Payments",
    bullets: [
      "Consultation fees are displayed before booking.",
      "Payment must be completed before the consultation unless otherwise specified.",
      "Refunds and cancellations are subject to InstantClinic’s Refund Policy.",
    ],
  },
  {
    title: "7. Privacy",
    content:
      "Your personal and medical information is handled according to our Privacy Policy. We implement reasonable security measures to protect user data; however, no online system can guarantee absolute security.",
  },
  {
    title: "8. Prescription Policy",
    content:
      "Doctors may issue electronic prescriptions where permitted by applicable law. Certain medicines may not be prescribed through teleconsultation in accordance with applicable regulations.",
  },
  {
    title: "9. Intellectual Property",
    content:
      "All content, logos, trademarks, software, and website materials are the property of InstantClinic or their respective owners and may not be copied or reproduced without prior written permission.",
  },
  {
    title: "10. Limitation of Liability",
    bullets: [
      "Medical outcomes resulting from consultations.",
      "Interruptions caused by internet connectivity or technical failures.",
      "User-provided inaccurate information.",
      "Delays caused by circumstances beyond our reasonable control.",
    ],
  },
  {
    title: "11. Account Suspension",
    content:
      "InstantClinic reserves the right to suspend or terminate any account that violates these Terms & Conditions, engages in fraudulent activity, or misuses the platform.",
  },
  {
    title: "12. Changes to These Terms",
    content:
      "We may update these Terms & Conditions from time to time. Continued use of the platform after changes become effective constitutes acceptance of the revised terms.",
  },
  {
    title: "13. Governing Law",
    content:
      "These Terms & Conditions shall be governed by and interpreted in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the competent courts.",
  },
  {
    title: "14. Contact Us",
    content:
      "For questions regarding these Terms & Conditions, please contact InstantClinic through the contact details provided on our website.",
  },
];

const Terms = () => {
  useEffect(() => {
    applySeo({
      title: "Terms & Conditions | Online Consultation Rules | Instant Clinic",
      description:
        "Terms & conditions for using Instant Clinic: medical disclaimer, patient and doctor responsibilities, appointment & payment rules, cancellations, refunds and governing law in India.",
      canonical: `${SITE_URL}/terms`,
      image: `${SITE_URL}/og-image.jpg`,
      keywords: [
        "InstantClinic terms and conditions",
        "telemedicine terms India",
        "online doctor consultation terms",
        "medical disclaimer",
        "InstantClinic privacy",
        "doctor consultation terms",
      ],
      jsonLd: [
        organizationSchema,
        webPageSchema({
          name: "Terms & Conditions | InstantClinic",
          url: `${SITE_URL}/terms`,
          description:
            "Read the InstantClinic Terms & Conditions. By using our telemedicine platform you agree to our medical disclaimer, user responsibilities, privacy practices, and governing law.",
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Terms & Conditions", url: "/terms" },
        ]),
      ],
    });
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section aria-labelledby="terms-heading" className="pt-32 pb-12 lg:pb-16 bg-gradient-soft">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-6">
            <FileText className="w-4 h-4" />
            Legal
          </div>
          <h1 id="terms-heading" className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            Terms & Conditions
          </h1>
          <p className="text-muted-foreground">Effective Date: June 30, 2026</p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-background">
        <div className="container max-w-3xl">
          <p className="text-lg text-muted-foreground leading-relaxed mb-10">
            Welcome to InstantClinic. By accessing or using our platform, website, or mobile services, you agree to
            comply with these Terms & Conditions. If you do not agree with these terms, please do not use our services.
          </p>

          <div className="space-y-10">
            {sections.map((s) => (
              <article key={s.title} className="scroll-mt-28">
                <h2 className="font-display text-xl lg:text-2xl font-semibold mb-3">{s.title}</h2>
                {s.intro && <p className="text-muted-foreground mb-3">{s.intro}</p>}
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

export default Terms;
