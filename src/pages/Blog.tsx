import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BLOG_CATEGORIES, type BlogPost, WHATSAPP_URL } from "@/lib/blog";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema } from "@/lib/seoHelpers";
import { Search, Clock, ArrowRight, MessageCircle, Calendar } from "lucide-react";
import { format } from "date-fns";

const Blog = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");

  useEffect(() => {
    applySeo({
      title: "Health Blog | Doctor-Reviewed Articles in India | Instant Clinic",
      description:
        "Doctor-reviewed health articles on diabetes, PCOS, heart health, mental wellness, skin & child care — practical advice written by verified Indian doctors at Instant Clinic.",
      canonical: `${SITE_URL}/blog`,
      keywords: [
        "health blog India",
        "medical articles",
        "diabetes blog",
        "PCOS blog",
        "doctor blog",
        "Instant Clinic blog",
      ],
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Instant Clinic Health Blog",
          url: `${SITE_URL}/blog`,
          publisher: {
            "@type": "Organization",
            name: "Instant Clinic",
            url: SITE_URL,
          },
        },
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
        ]),
      ],
    });
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("published", true)
        .order("published_at", { ascending: false });
      setPosts((data ?? []) as unknown as BlogPost[]);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return posts.filter((p) => {
      if (cat !== "All" && p.category !== cat) return false;
      if (!needle) return true;
      return (
        p.title.toLowerCase().includes(needle) ||
        (p.excerpt ?? "").toLowerCase().includes(needle) ||
        (p.focus_keyword ?? "").toLowerCase().includes(needle)
      );
    });
  }, [posts, q, cat]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero */}
      <section className="pt-32 pb-12 bg-gradient-to-b from-primary/10 via-background to-background">
        <div className="container max-w-5xl text-center">
          <Badge variant="secondary" className="mb-4">Doctor-reviewed · EEAT compliant</Badge>
          <h1 className="font-display text-4xl md:text-6xl font-semibold tracking-tight">
            Instant Clinic <span className="text-primary">Health Blog</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
            Trusted medical information by healthcare professionals.
          </p>

          <div className="mt-8 max-w-xl mx-auto relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search articles: diabetes, PCOS, anxiety…"
              className="h-14 pl-12 rounded-full bg-card shadow-soft text-base"
              aria-label="Search blog"
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-2 justify-center">
            {["All", ...BLOG_CATEGORIES].map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-smooth ${
                  cat === c
                    ? "bg-primary text-primary-foreground shadow-soft"
                    : "bg-card text-muted-foreground hover:text-foreground border border-border"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Posts */}
      <section className="py-16">
        <div className="container">
          {loading ? (
            <div className="text-center text-muted-foreground py-16">Loading articles…</div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-muted-foreground py-16">
              No articles found. Try a different keyword or category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((p) => (
                <Link
                  key={p.id}
                  to={`/blog/${p.slug}`}
                  className="group block"
                >
                  <Card className="overflow-hidden h-full hover:shadow-elevated hover:-translate-y-1 transition-smooth">
                    <div className="aspect-[16/10] bg-secondary overflow-hidden">
                      {p.featured_image ? (
                        <img
                          src={p.featured_image}
                          alt={p.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-hero" />
                      )}
                    </div>
                    <div className="p-6">
                      <Badge variant="secondary" className="mb-3">{p.category}</Badge>
                      <h2 className="font-display text-xl font-semibold leading-tight group-hover:text-primary transition-smooth">
                        {p.title}
                      </h2>
                      {p.excerpt && (
                        <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{p.excerpt}</p>
                      )}
                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{p.published_at ? format(new Date(p.published_at), "MMM d, yyyy") : ""}</span>
                        <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{p.reading_time} min read</span>
                      </div>
                      <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                        <span className="text-xs font-medium text-foreground">{p.author_name}</span>
                        <span className="text-primary text-sm font-medium inline-flex items-center gap-1 group-hover:gap-2 transition-smooth">
                          Read full article <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA banner */}
      <section className="py-14 bg-gradient-hero text-primary-foreground">
        <div className="container text-center">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">
            Need medical advice?
          </h2>
          <p className="mt-3 opacity-90 max-w-2xl mx-auto">
            Browse doctor profiles and appointment options across India with Instant Clinic.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            <Button asChild variant="accent" size="lg" className="rounded-full">
              <Link to="/doctors">Book Consultation</Link>
            </Button>
            <Button asChild size="lg" className="rounded-full bg-background text-foreground hover:bg-background/90">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" /> WhatsApp Support
              </a>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Blog;
