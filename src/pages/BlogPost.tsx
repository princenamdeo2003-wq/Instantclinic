import NoIndex from "@/components/NoIndex";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema, organizationSchema } from "@/lib/seoHelpers";
import { WHATSAPP_URL, type BlogPost as BlogPostT } from "@/lib/blog";
import { Clock, Calendar, ArrowLeft, MessageCircle, Share2, Stethoscope, ShieldCheck, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import DOMPurify from "dompurify";

type TocItem = { id: string; text: string; level: 2 | 3 };

const slugifyHeading = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60);

// Lightweight markdown-ish renderer: supports ## H2, ### H3, paragraphs, bullet lists,
// pipe tables, inline **bold** and [links](/path).
// Adds `id` to headings for TOC anchoring.
const inline = (s: string) =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      '<a href="$2" class="text-primary underline underline-offset-2 hover:no-underline">$1</a>',
    );


const renderArticle = (content: string): { html: string; toc: TocItem[] } => {
  const toc: TocItem[] = [];
  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const html = blocks
    .map((raw) => {
      const block = raw.trim();
      if (!block) return "";
      if (block.startsWith("### ")) {
        const text = block.slice(4).trim();
        const id = slugifyHeading(text);
        toc.push({ id, text, level: 3 });
        return `<h3 id="${id}" class="font-display text-xl font-semibold mt-8 mb-3 scroll-mt-28">${inline(text)}</h3>`;
      }
      if (block.startsWith("## ")) {
        const text = block.slice(3).trim();
        const id = slugifyHeading(text);
        toc.push({ id, text, level: 2 });
        return `<h2 id="${id}" class="font-display text-2xl md:text-3xl font-semibold mt-10 mb-4 scroll-mt-28">${inline(text)}</h2>`;
      }
      const lines = block.split("\n");
      if (lines.length >= 2 && lines.every((l) => l.trim().startsWith("|"))) {
        const cells = (l: string) =>
          l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const isDivider = (l: string) => /^\|[\s:|-]+\|?$/.test(l.trim());
        const head = cells(lines[0]);
        const bodyLines = lines.slice(isDivider(lines[1] ?? "") ? 2 : 1);
        const thead = `<thead><tr>${head
          .map(
            (c) =>
              `<th class="border border-border bg-muted px-3 py-2 text-left text-sm font-semibold">${inline(c)}</th>`,
          )
          .join("")}</tr></thead>`;
        const tbody = `<tbody>${bodyLines
          .map(
            (l) =>
              `<tr>${cells(l)
                .map(
                  (c) =>
                    `<td class="border border-border px-3 py-2 align-top text-sm text-foreground/90">${inline(c)}</td>`,
                )
                .join("")}</tr>`,
          )
          .join("")}</tbody>`;
        return `<div class="my-6 overflow-x-auto"><table class="w-full border-collapse">${thead}${tbody}</table></div>`;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        const items = lines
          .map((l) => `<li class="ml-5 list-disc marker:text-primary">${inline(l.replace(/^[-*]\s+/, ""))}</li>`)
          .join("");
        return `<ul class="space-y-2 my-4">${items}</ul>`;
      }
      return `<p class="leading-relaxed text-foreground/90 my-4">${inline(block).replace(/\n/g, "<br/>")}</p>`;
    })
    .join("\n");
  return { html, toc };
};


const BlogPostPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPostT | null>(null);
  const [related, setRelated] = useState<BlogPostT[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    (async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle();
      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setPost(data as unknown as BlogPostT);
      const { data: rel } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("published", true)
        .eq("category", (data as any).category)
        .neq("slug", slug)
        .order("published_at", { ascending: false })
        .limit(3);
      setRelated((rel ?? []) as unknown as BlogPostT[]);
      setLoading(false);
    })();
  }, [slug]);

  const rendered = useMemo(() => (post ? renderArticle(post.content) : { html: "", toc: [] }), [post]);

  useEffect(() => {
    if (!post) return;
    const url = `${SITE_URL}/blog/${post.slug}`;
    const title = post.meta_title || `${post.title} | Instant Clinic`;
    const description =
      post.meta_description ||
      post.excerpt ||
      `${post.title} — doctor-reviewed medical article by ${post.author_name} on Instant Clinic.`;
    const image = post.featured_image || `${SITE_URL}/og-image.jpg`;

    const articleSchema = {
      "@context": "https://schema.org",
      "@type": ["Article", "MedicalWebPage"],
      headline: post.title,
      description,
      image: [image],
      datePublished: post.published_at,
      dateModified: post.updated_at,
      mainEntityOfPage: url,
      inLanguage: "en-IN",
      articleSection: post.category,
      author: {
        "@type": "Physician",
        name: post.author_name,
        ...(post.author_credentials ? { hasCredential: post.author_credentials } : {}),
      },
      publisher: {
        "@type": "Organization",
        name: "Instant Clinic",
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.jpeg` },
      },
      keywords: post.focus_keyword || post.category,
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", "h2", ".article-excerpt", "[data-speakable]"],
      },
    };


    const faqSchema =
      post.faqs?.length > 0
        ? {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: post.faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }
        : null;

    const crumbs = breadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Blog", url: "/blog" },
      { name: post.title, url: `/blog/${post.slug}` },
    ]);

    applySeo({
      title,
      description,
      canonical: url,
      image,
      type: "article",
      keywords: [post.focus_keyword || post.title, post.category, "Instant Clinic", "online doctor consultation India"],
      jsonLd: [organizationSchema, articleSchema, crumbs, ...(faqSchema ? [faqSchema] : [])],
    });
  }, [post]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 pb-20 container text-center text-muted-foreground">Loading article…</div>
        <Footer />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 pb-20 container text-center">
          <NoIndex /><h1 className="font-display text-3xl font-semibold mb-3">Article not found</h1>
          <p className="text-muted-foreground mb-6">This blog post may have been moved or unpublished.</p>
          <Button onClick={() => navigate("/blog")}><ArrowLeft className="w-4 h-4" /> Back to blog</Button>
        </div>
        <Footer />
      </div>
    );
  }

  const shareUrl = `${SITE_URL}/blog/${post.slug}`;
  const shareText = encodeURIComponent(post.title);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <article className="pt-28 pb-20">
        <div className="container max-w-5xl">
          <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 mb-6">
            <ArrowLeft className="w-4 h-4" /> All articles
          </Link>

          <Badge variant="secondary" className="mb-4">{post.category}</Badge>
          <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-4 text-lg text-muted-foreground max-w-3xl">{post.excerpt}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-gradient-hero text-primary-foreground grid place-items-center">
                <Stethoscope className="w-4 h-4" />
              </span>
              <span><span className="font-medium text-foreground">{post.author_name}</span>{post.author_credentials ? ` · ${post.author_credentials}` : ""}</span>
            </span>
            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />{post.published_at ? format(new Date(post.published_at), "MMM d, yyyy") : ""}</span>
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{post.reading_time} min read</span>
            <span className="flex items-center gap-1.5 text-primary"><ShieldCheck className="w-4 h-4" />Medically reviewed</span>
          </div>

          {post.featured_image && (
            <div className="mt-8 rounded-2xl overflow-hidden shadow-elevated">
              <img
                src={post.featured_image}
                alt={post.title}
                loading="eager"
                className="w-full aspect-[16/9] object-cover"
              />
            </div>
          )}

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-10">
            <div>
              {/* Mobile TOC */}
              {rendered.toc.length > 0 && (
                <Card className="p-5 mb-8 lg:hidden">
                  <div className="font-semibold mb-2">Table of contents</div>
                  <ul className="space-y-1.5 text-sm">
                    {rendered.toc.map((t) => (
                      <li key={t.id} className={t.level === 3 ? "pl-4" : ""}>
                        <a href={`#${t.id}`} className="text-primary hover:underline">{t.text}</a>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              <div
                className="prose prose-neutral max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(rendered.html, { USE_PROFILES: { html: true } }) }}
              />

              {/* FAQs */}
              {post.faqs?.length > 0 && (
                <section className="mt-12">
                  <h2 className="font-display text-2xl md:text-3xl font-semibold mb-4">Frequently asked questions</h2>
                  <Accordion type="single" collapsible className="w-full">
                    {post.faqs.map((f, i) => (
                      <AccordionItem key={i} value={`faq-${i}`}>
                        <AccordionTrigger className="text-left text-base">{f.question}</AccordionTrigger>
                        <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                          {f.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>
              )}

              {/* Share */}
              <div className="mt-12 flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium flex items-center gap-1.5"><Share2 className="w-4 h-4" /> Share:</span>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">Twitter</a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /> WhatsApp</a>
                </Button>
                <Button variant="ghost" size="sm" onClick={copyLink}>Copy link</Button>
              </div>

              {/* Author / Reviewed-by card */}
              <Card className="mt-10 p-6 flex flex-wrap items-center gap-4 bg-secondary/40 border-primary/20">
                <div className="w-14 h-14 rounded-full bg-gradient-hero text-primary-foreground grid place-items-center">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <div className="font-semibold">Reviewed by {post.author_name}</div>
                  <div className="text-sm text-muted-foreground">{post.author_credentials ?? "Verified medical professional"}</div>
                </div>
                <Button asChild variant="hero" className="rounded-full">
                  <Link to="/doctors">Consult a Doctor</Link>
                </Button>
              </Card>

              {/* Medical disclaimer */}
              <Card className="mt-6 p-5 border-accent/40 bg-accent/5">
                <div className="flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    <span className="font-semibold text-foreground">Medical disclaimer:</span> The content on this page is for general
                    informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment.
                    Always seek the advice of a qualified physician for any medical condition.
                  </div>
                </div>
              </Card>

              {/* Inline CTA */}
              <Card className="mt-6 p-6 md:p-8 bg-gradient-hero text-primary-foreground">
                <h3 className="font-display text-xl md:text-2xl font-semibold">Book Online Consultation</h3>
                <p className="mt-2 opacity-90 text-sm md:text-base">
                  Talk to verified Indian doctors in minutes — video, chat or in-clinic.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="accent" className="rounded-full">
                    <Link to="/doctors">Book Consultation</Link>
                  </Button>
                  <Button asChild className="rounded-full bg-background text-foreground hover:bg-background/90">
                    <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /> WhatsApp</a>
                  </Button>
                </div>
              </Card>
            </div>

            {/* Sidebar TOC + CTA */}
            <aside className="hidden lg:block">
              <div className="sticky top-28 space-y-4">
                {rendered.toc.length > 0 && (
                  <Card className="p-5">
                    <div className="font-semibold mb-3">Table of contents</div>
                    <ul className="space-y-2 text-sm">
                      {rendered.toc.map((t) => (
                        <li key={t.id} className={t.level === 3 ? "pl-4" : ""}>
                          <a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">{t.text}</a>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
                <Card className="p-5 bg-gradient-hero text-primary-foreground">
                  <div className="font-semibold mb-2">Need help?</div>
                  <p className="text-sm opacity-90 mb-3">Browse Indian doctor profiles and available appointment slots.</p>
                  <Button asChild variant="accent" className="w-full rounded-full">
                    <Link to="/doctors">Consult Doctor Now</Link>
                  </Button>
                </Card>
              </div>
            </aside>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <section className="mt-16">
              <h2 className="font-display text-2xl md:text-3xl font-semibold mb-6">Related articles</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {related.map((r) => (
                  <Link key={r.id} to={`/blog/${r.slug}`} className="group">
                    <Card className="overflow-hidden h-full hover:shadow-elevated hover:-translate-y-1 transition-smooth">
                      <div className="aspect-[16/10] bg-secondary overflow-hidden">
                        {r.featured_image ? (
                          <img src={r.featured_image} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-smooth" />
                        ) : <div className="w-full h-full bg-gradient-hero" />}
                      </div>
                      <div className="p-5">
                        <Badge variant="secondary" className="mb-2">{r.category}</Badge>
                        <div className="font-display text-lg font-semibold leading-tight group-hover:text-primary">{r.title}</div>
                        <div className="mt-2 text-xs text-muted-foreground flex items-center gap-3">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{r.reading_time} min</span>
                          <span>{r.author_name}</span>
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>

      {/* Sticky mobile CTA */}
      <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 flex gap-2">
        <Button asChild variant="hero" className="flex-1 rounded-full shadow-elevated">
          <Link to="/doctors"><Stethoscope className="w-4 h-4" /> Consult Doctor Now</Link>
        </Button>
        <Button asChild size="icon" className="rounded-full h-11 w-11 bg-[#25D366] hover:bg-[#1ebe57] text-white shadow-elevated">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle className="w-5 h-5" /></a>
        </Button>
      </div>

      <Footer />
    </div>
  );
};

export default BlogPostPage;
