import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, PlayCircle, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

type Check = {
  id: string;
  run_id: string;
  url: string;
  checked_at: string;
  http_status: number | null;
  jsonld_count: number | null;
  jsonld_valid: boolean | null;
  jsonld_types: string[] | null;
  jsonld_errors: string | null;
  gsc_coverage: string | null;
  gsc_verdict: string | null;
  gsc_rich_results: any;
  last_crawl: string | null;
  notes: string | null;
};

const SeoChecksCard = () => {
  const [rows, setRows] = useState<Check[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = async () => {
    setLoading(true);
    // Latest 1 row per URL by grabbing the most recent run.
    const { data: latest } = await supabase
      .from("seo_checks")
      .select("*")
      .order("checked_at", { ascending: false })
      .limit(1);
    if (latest && latest.length > 0) {
      const { data } = await supabase
        .from("seo_checks")
        .select("*")
        .eq("run_id", latest[0].run_id)
        .order("url", { ascending: true });
      setRows((data ?? []) as Check[]);
    } else {
      setRows([]);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const runAudit = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("seo-audit", { body: {} });
      if (error) throw error;
      toast.success(`Audit complete: ${(data as any)?.count ?? 0} URLs checked`);
      await load();
    } catch (e: any) {
      toast.error(`Audit failed: ${e.message ?? e}`);
    } finally {
      setRunning(false);
    }
  };

  const richBadge = (r: Check) => {
    const v = r.gsc_verdict;
    if (v === "PASS") return <Badge variant="secondary" className="bg-green-100 text-green-800">PASS</Badge>;
    if (v === "FAIL") return <Badge variant="destructive">FAIL</Badge>;
    if (v === "NEUTRAL") return <Badge variant="outline">Unknown</Badge>;
    return <Badge variant="outline">—</Badge>;
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-xl font-semibold">SEO health checks</h3>
          <p className="text-sm text-muted-foreground">
            Daily automated JSON-LD validity + Google Search Console crawl status. Runs at 03:15 UTC.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
          <Button size="sm" onClick={runAudit} disabled={running}>
            {running ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PlayCircle className="w-4 h-4 mr-2" />}
            Run now
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No audits yet. Click "Run now" to trigger the first check.
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground mb-3">
            Last run: {format(new Date(rows[0].checked_at), "PPP p")} · {rows.length} URLs
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground border-b">
                <tr>
                  <th className="py-2 pr-3">URL</th>
                  <th className="py-2 pr-3">HTTP</th>
                  <th className="py-2 pr-3">JSON-LD</th>
                  <th className="py-2 pr-3">Types</th>
                  <th className="py-2 pr-3">GSC coverage</th>
                  <th className="py-2 pr-3">Rich</th>
                  <th className="py-2 pr-3">Last crawl</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 align-top">
                    <td className="py-2 pr-3 max-w-[280px] truncate">
                      <a href={r.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        {r.url.replace(/^https?:\/\/(www\.)?instantclinic\.online/, "") || "/"}
                      </a>
                    </td>
                    <td className="py-2 pr-3">
                      {r.http_status === 200 ? (
                        <span className="text-green-700">200</span>
                      ) : (
                        <span className="text-red-700">{r.http_status ?? "err"}</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="inline-flex items-center gap-1">
                        {r.jsonld_valid ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <AlertCircle className="w-4 h-4 text-amber-600" />}
                        {r.jsonld_count ?? 0}
                      </span>
                    </td>
                    <td className="py-2 pr-3 max-w-[240px]">
                      <div className="flex flex-wrap gap-1">
                        {(r.jsonld_types ?? []).slice(0, 4).map((t, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] font-normal">{t}</Badge>
                        ))}
                        {(r.jsonld_types ?? []).length > 4 && (
                          <Badge variant="outline" className="text-[10px]">+{(r.jsonld_types ?? []).length - 4}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-xs">{r.gsc_coverage ?? "—"}</td>
                    <td className="py-2 pr-3">{richBadge(r)}</td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">
                      {r.last_crawl ? format(new Date(r.last_crawl), "MMM d, yyyy") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
};

export default SeoChecksCard;
