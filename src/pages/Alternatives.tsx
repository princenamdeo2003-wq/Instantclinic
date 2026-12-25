import { useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, webPageSchema } from "@/lib/seoHelpers";
import { COMPETITORS } from "@/lib/competitors";

const Alternatives = () => {
  useEffect(() => {
    const url = `${SITE_URL}/alternatives`;
    applySeo({
      title: "InstantClinic vs Other Doctor Apps in India — Compare",
      description:
        "Honest comparisons of InstantClinic with Practo, Apollo 24|7, Tata 1mg and Justdial — free doctor listings, offline token tracking and secure in-site video consultations.",
      canonical: url,
      keywords: COMPETITORS.flatMap((c) => c.keywords).slice(0, 20),
      jsonLd: [
        webPageSchema({
          name: "InstantClinic vs other doctor booking platforms",
          url,
          description:
            "Compare InstantClinic with popular Indian healthcare platforms for doctor discovery, appointments and consultations.",
        }),
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Comparisons", url: "/alternatives" },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: COMPETITORS.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `InstantClinic vs ${c.name}`,
            url: `${SITE_URL}/alternatives/${c.slug}`,
          })),
        },
      ],
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="container mx-auto px-4 pt-32 pb-12 md:pb-16 max-w-4xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden>/</span> Comparisons
          </nav>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            InstantClinic compared with other doctor booking platforms
          </h1>
          <p className="mt-4 text-muted-foreground">
            Looking for an alternative to a popular health app? These pages explain, in plain
            language, how InstantClinic is different — free doctor listings with registration details, live token
            tracking for offline clinic visits, and secure in-site video consultations.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {COMPETITORS.map((c) => (
              <Card key={c.slug} className="p-5 flex flex-col">
                <h2 className="text-lg font-semibold">InstantClinic vs {c.name}</h2>
                <p className="mt-2 text-sm text-muted-foreground flex-1">{c.about}</p>
                <Button asChild variant="outline" className="mt-4 self-start">
                  <Link to={`/alternatives/${c.slug}`}>
                    Read comparison <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </Card>
            ))}
          </div>

          <div className="mt-12 rounded-lg border p-6 bg-muted/40">
            <h2 className="text-xl font-semibold">Ready to book?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Find a doctor near you — registration details on profiles — and book an online or offline appointment in seconds.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild><Link to="/doctors">Find a doctor</Link></Button>
              <Button asChild variant="outline"><Link to="/for-doctors">List your practice free</Link></Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Alternatives;
