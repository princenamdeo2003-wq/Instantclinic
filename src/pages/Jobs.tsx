import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collegeSlug } from "@/lib/collegeSlug";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema } from "@/lib/seoHelpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Building2, Loader2, BriefcaseMedical } from "lucide-react";

export type JobPost = {
  id: string;
  title: string;
  college: string;
  location: string | null;
  post_type: string;
  specialty: string | null;
  stipend: string | null;
  last_date: string | null;
  apply_link: string | null;
  details: string | null;
  created_at: string;
};

export type JobsProps = {
  pageTitle?: string;
  pageSubtitle?: string;
  pageDescription?: string;
  canonicalPath?: string;
  keywords?: string[];
  initialFilter?: "All" | "JR" | "SR" | "MO";
  heading?: string;
  intro?: string;
};

const FILTERS = ["All", "JR", "SR", "MO"] as const;

const EMPLOYMENT_TYPES: Record<string, string> = {
  JR: "FULL_TIME",
  SR: "FULL_TIME",
  MO: "FULL_TIME",
};

export const jobPostingSchema = (j: JobPost) => {
  const posted = j.created_at.slice(0, 10);
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: j.title,
    description:
      j.details ||
      `${j.title} vacancy at ${j.college}${j.location ? `, ${j.location}` : ""}. ${j.post_type} post recruitment notification.`,
    datePosted: posted,
    ...(j.last_date ? { validThrough: j.last_date } : {}),
    employmentType: EMPLOYMENT_TYPES[j.post_type] ?? "FULL_TIME",
    hiringOrganization: {
      "@type": "Organization",
      name: j.college,
      ...(j.apply_link ? { sameAs: j.apply_link } : {}),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(j.location ? { addressLocality: j.location } : {}),
        addressCountry: "IN",
      },
    },
    ...(j.stipend
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "INR",
            value: { "@type": "QuantitativeValue", description: j.stipend, unitText: "MONTH" },
          },
        }
      : {}),
    ...(j.apply_link ? { directApply: true, url: j.apply_link } : {}),
    occupationalCategory: "29-1060.00",
  };
};

const Jobs = ({
  pageTitle = "Medical Vacancy (JR/SR/MO) | Instant Clinic",
  pageSubtitle = "(JR/SR/MO)",
  pageDescription = "Latest medical college vacancies in India for Junior Resident, Senior Resident and Medical Officer posts, updated regularly by Instant Clinic.",
  canonicalPath = "/jobs",
  keywords = [
    "medical vacancy",
    "JR vacancy",
    "SR vacancy",
    "medical officer vacancy",
    "junior resident jobs India",
    "senior resident jobs",
    "medical college recruitment",
  ],
  initialFilter = "All",
  heading = "Medical Vacancy",
  intro = "Notifications from medical colleges and hospitals, posted and verified by the Instant Clinic team.",
}: JobsProps) => {
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(initialFilter);

  const visible = filter === "All" ? jobs : jobs.filter((j) => j.post_type === filter);

  useEffect(() => {
    if (loading) return;
    // Empty landing pages are soft 404s; landing pages whose list is identical
    // to /jobs are duplicates, so they point their canonical at /jobs.
    const isEmpty = visible.length === 0;
    // Empty or duplicate landing pages point their canonical at /jobs instead of
    // using noindex, so Google never reports sitemap pages as "Excluded by noindex".
    const duplicatesHub =
      canonicalPath !== "/jobs" && (isEmpty || visible.length === jobs.length);
    const canonical = duplicatesHub ? "/jobs" : canonicalPath;
    applySeo({
      title: pageTitle,
      description: pageDescription,
      canonical: `${SITE_URL}${canonical}`,
      keywords,
      robots: "index, follow",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: heading, url: canonical },
        ]),
        ...visible.map(jobPostingSchema),
      ],
    });
  }, [loading, pageTitle, pageDescription, canonicalPath, keywords, heading, jobs, visible]);


  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("job_posts")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });
      setJobs((data ?? []) as JobPost[]);
      setLoading(false);
    };
    load();
  }, []);



  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container pt-28 pb-16">
        <header className="max-w-2xl">
          <Badge variant="secondary" className="rounded-full mb-3">
            <BriefcaseMedical className="w-3.5 h-3.5 mr-1" /> Career board
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{heading}</h1>
          <p className="mt-2 text-lg text-muted-foreground">{pageSubtitle}</p>
          <p className="mt-3 text-sm text-muted-foreground">{intro}</p>
        </header>

        <div className="mt-6 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-smooth border ${
                filter === f
                  ? "bg-primary text-primary-foreground border-transparent"
                  : "border-border text-muted-foreground hover:bg-secondary"
              }`}
            >
              {f === "All" ? "All posts" : f}
            </button>
          ))}
        </div>

        <section className="mt-8">
          <h2 className="sr-only">Latest medical college vacancy notifications</h2>
          {loading ? (
            <div className="py-16 grid place-items-center text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : visible.length === 0 ? (
            <Card className="p-10 text-center text-muted-foreground">
              No vacancy notifications right now. Please check back soon.
            </Card>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {visible.map((j) => (
                <li key={j.id}>
                  <Card className="p-5 h-full flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-semibold leading-snug">{j.title}</h3>
                      <Badge className="shrink-0">{j.post_type}</Badge>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                      <Building2 className="w-4 h-4 shrink-0" />
                      <Link
                        to={`/jobs/college/${collegeSlug(j.college)}`}
                        className="hover:text-primary hover:underline"
                      >
                        {j.college}
                      </Link>
                    </div>
                    {j.apply_link && (
                      <Button asChild variant="hero" className="rounded-full mt-4 self-start">
                        <a href={j.apply_link}>View notification</a>
                      </Button>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Jobs;
