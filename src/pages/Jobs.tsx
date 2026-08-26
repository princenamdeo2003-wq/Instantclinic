import { useEffect, useState } from "react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { SITE_URL, breadcrumbSchema } from "@/lib/seoHelpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Building2, CalendarDays, IndianRupee, MapPin, Loader2, BriefcaseMedical } from "lucide-react";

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

const FILTERS = ["All", "JR", "SR", "MO"] as const;

const Jobs = () => {
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  useEffect(() => {
    applySeo({
      title: "Medical Vacancy (JR/SR/MO) | Instant Clinic",
      description:
        "Latest medical college vacancies in India for Junior Resident, Senior Resident and Medical Officer posts, updated regularly by Instant Clinic.",
      canonical: `${SITE_URL}/jobs`,
      keywords: [
        "medical vacancy",
        "JR vacancy",
        "SR vacancy",
        "medical officer vacancy",
        "junior resident jobs India",
        "senior resident jobs",
        "medical college recruitment",
      ],
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Medical Vacancy", url: "/jobs" },
        ]),
      ],
    });
  }, []);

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

  const visible = filter === "All" ? jobs : jobs.filter((j) => j.post_type === filter);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container pt-28 pb-16">
        <header className="max-w-2xl">
          <Badge variant="secondary" className="rounded-full mb-3">
            <BriefcaseMedical className="w-3.5 h-3.5 mr-1" /> Career board
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Medical Vacancy</h1>
          <p className="mt-2 text-lg text-muted-foreground">(JR/SR/MO)</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Notifications from medical colleges and hospitals, posted and verified by the Instant Clinic team.
          </p>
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
                    <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 shrink-0" /> {j.college}
                      </div>
                      {j.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 shrink-0" /> {j.location}
                        </div>
                      )}
                      {j.stipend && (
                        <div className="flex items-center gap-2">
                          <IndianRupee className="w-4 h-4 shrink-0" /> {j.stipend}
                        </div>
                      )}
                      {j.last_date && (
                        <div className="flex items-center gap-2">
                          <CalendarDays className="w-4 h-4 shrink-0" /> Last date:{" "}
                          {new Date(j.last_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </div>
                      )}
                    </div>
                    {j.specialty && (
                      <div className="mt-3">
                        <Badge variant="secondary">{j.specialty}</Badge>
                      </div>
                    )}
                    {j.details && <p className="mt-3 text-sm whitespace-pre-line">{j.details}</p>}
                    {j.apply_link && (
                      <Button asChild variant="hero" className="rounded-full mt-4 self-start">
                        <a href={j.apply_link} target="_blank" rel="noopener noreferrer">
                          View notification
                        </a>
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
