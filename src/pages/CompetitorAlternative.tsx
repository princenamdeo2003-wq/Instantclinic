import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, webPageSchema } from "@/lib/seoHelpers";
import { getCompetitor } from "@/lib/competitors";

const CompetitorAlternative = ({ fixedSlug }: { fixedSlug?: string }) => {
  const { slug: paramSlug } = useParams();
  const slug = fixedSlug ?? paramSlug;
  const c = getCompetitor(slug);

  useEffect(() => {
    if (!c) return;
    const url = c.slug === "practo" ? `${SITE_URL}/practo-alternative` : `${SITE_URL}/alternatives/${c.slug}`;
    applySeo({
      title: c.slug === "practo" ? "Practo Alternative in India — Online Doctor Consultation | InstantClinic" : `${c.name} alternative in India — InstantClinic`,
      description: `Looking for a ${c.name} alternative? Compare InstantClinic: free verified doctor listings, offline token tracking and secure in-site video consultations.`,
      canonical: url,
      keywords: c.keywords,
      type: "article",
      jsonLd: [
        webPageSchema({
          name: `InstantClinic vs ${c.name}`,
          url,
          description: `An honest comparison of InstantClinic and ${c.name} for patients and doctors in India.`,
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Comparisons", url: "/alternatives" },
          { name: `vs ${c.name}`, url: c.slug === "practo" ? "/practo-alternative" : `/alternatives/${c.slug}` },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: c.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
    });
  }, [c]);

  if (!c) return <Navigate to="/alternatives" replace />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <article className="container mx-auto px-4 py-12 md:py-16 max-w-3xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden>/</span>{" "}
            <Link to="/alternatives" className="hover:text-foreground">Comparisons</Link>{" "}
            <span aria-hidden>/</span> vs {c.name}
          </nav>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {c.name} alternative in India: how InstantClinic compares
          </h1>
          <p className="mt-4 text-muted-foreground">{c.about}</p>
          <p className="mt-3 text-muted-foreground">
            InstantClinic is a free doctor discovery and appointment platform built for Indian
            patients and independent doctors — including smaller cities. Below is a plain comparison
            so you can decide what fits you. InstantClinic is not affiliated with {c.name};
            all names belong to their respective owners.
          </p>

          <h2 className="mt-10 text-2xl font-semibold">Side-by-side comparison</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border rounded-lg overflow-hidden">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-3 font-semibold">What matters</th>
                  <th className="text-left p-3 font-semibold">{c.name}</th>
                  <th className="text-left p-3 font-semibold">InstantClinic</th>
                </tr>
              </thead>
              <tbody>
                {c.differences.map((d) => (
                  <tr key={d.label} className="border-t align-top">
                    <td className="p-3 font-medium">{d.label}</td>
                    <td className="p-3 text-muted-foreground">{d.them}</td>
                    <td className="p-3">{d.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 text-2xl font-semibold">Why patients choose InstantClinic</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              "Every doctor profile shows medical registration number, specialty and experience",
              "Book online video consultations or offline clinic visits",
              "Track your live token number so you don't wait in the queue",
              "Prescriptions shared as a downloadable PDF",
              "No platform markup — you pay the doctor's own fee",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-2xl font-semibold">Frequently asked questions</h2>
          <div className="mt-4 space-y-4">
            {c.faqs.map((f) => (
              <Card key={f.q} className="p-5">
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </Card>
            ))}
          </div>

          <div className="mt-12 rounded-lg border p-6 bg-muted/40">
            <h2 className="text-xl font-semibold">Try InstantClinic today</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild><Link to="/doctors">Find a verified doctor</Link></Button>
              <Button asChild variant="outline"><Link to="/for-doctors">Doctors: list free</Link></Button>
              <Button asChild variant="ghost"><Link to="/alternatives">All comparisons</Link></Button>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default CompetitorAlternative;
