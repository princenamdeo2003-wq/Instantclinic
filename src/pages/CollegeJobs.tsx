import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema } from "@/lib/seoHelpers";
import { collegeSlug } from "@/lib/collegeSlug";
import type { JobPost } from "@/pages/Jobs";
import { jobPostingSchema } from "@/pages/Jobs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Building2, Loader2, BriefcaseMedical, ArrowLeft } from "lucide-react";

const CollegeJobs = () => {
  const { slug } = useParams<{ slug: string }>();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);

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

  const collegeJobs = useMemo(
    () => jobs.filter((j) => collegeSlug(j.college) === slug),
    [jobs, slug],
  );
  const collegeName = collegeJobs[0]?.college ?? null;

  useEffect(() => {
    if (loading) return;
    const name = collegeName ?? "Medical College";
    applySeo({
      title: `${name} Vacancy (JR/SR/MO) | Instant Clinic`,
      description: `Latest ${name} vacancy notifications for Junior Resident, Senior Resident and Medical Officer posts, updated by Instant Clinic.`,
      canonical: `${SITE_URL}/jobs/college/${slug}`,
      keywords: [
        `${name} vacancy`,
        `${name} JR vacancy`,
        `${name} SR vacancy`,
        "medical college recruitment",
        "medical officer vacancy",
      ],
      robots: collegeName ? "index, follow" : "noindex, follow",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Medical Vacancy", url: "/jobs" },
          { name, url: `/jobs/college/${slug}` },
        ]),
        ...collegeJobs.map(jobPostingSchema),
      ],
    });
  }, [loading, collegeName, slug, collegeJobs]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container pt-28 pb-16">
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
          <Link to="/jobs">
            <ArrowLeft className="w-4 h-4 mr-1" /> All vacancies
          </Link>
        </Button>
        <header className="max-w-2xl">
          <Badge variant="secondary" className="rounded-full mb-3">
            <BriefcaseMedical className="w-3.5 h-3.5 mr-1" /> Career board
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            {collegeName ?? "Medical College"} Vacancy
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">(JR/SR/MO)</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Latest vacancy notifications from {collegeName ?? "this medical college"}, posted and
            verified by the Instant Clinic team.
          </p>
        </header>

        <section className="mt-8">
          <h2 className="sr-only">
            {collegeName ?? "Medical college"} vacancy notifications
          </h2>
          {loading ? (
            <div className="py-16 grid place-items-center text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : collegeJobs.length === 0 ? (
            <Card className="p-10 text-center text-muted-foreground">
              No vacancy notifications from this college right now. Please check back soon.
            </Card>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {collegeJobs.map((j) => (
                <li key={j.id}>
                  <Card className="p-5 h-full flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-semibold leading-snug">{j.title}</h3>
                      <Badge className="shrink-0">{j.post_type}</Badge>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                      <Building2 className="w-4 h-4 shrink-0" /> {j.college}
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

export default CollegeJobs;
