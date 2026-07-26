import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, Pause, Play, MapPin, Building2 } from "lucide-react";
import { toast } from "sonner";

const HospitalsCard = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("hospitals").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: "approved" | "pending" | "suspended") => {
    const { error } = await supabase.from("hospitals").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success(`Marked ${status}`); load(); }
  };

  if (loading) return <div className="grid place-items-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {rows.map((h) => (
        <Card key={h.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" />
              <h3 className="font-medium truncate">{h.name}</h3>
              <Badge variant="secondary" className="capitalize">{h.kind}</Badge>
              <Badge className={h.status === "approved" ? "bg-primary/10 text-primary" : h.status === "suspended" ? "bg-destructive/10 text-destructive" : "bg-secondary text-secondary-foreground"}>{h.status}</Badge>
            </div>
            {(h.city || h.address) && (
              <p className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{[h.address, h.city].filter(Boolean).join(", ")}</p>
            )}
            {h.phone && <p className="text-xs text-muted-foreground mt-1">{h.phone}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {h.status !== "approved" && (
              <Button size="sm" variant="hero" onClick={() => setStatus(h.id, "approved")}><CheckCircle2 className="w-4 h-4" /> Approve</Button>
            )}
            {h.status === "approved" && (
              <Button size="sm" variant="ghost" onClick={() => setStatus(h.id, "suspended")}><Pause className="w-4 h-4" /> Suspend</Button>
            )}
            {h.status === "suspended" && (
              <Button size="sm" variant="soft" onClick={() => setStatus(h.id, "approved")}><Play className="w-4 h-4" /> Reactivate</Button>
            )}
            <a href={`/h/${h.id}`} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="ghost">View</Button></a>
          </div>
        </Card>
      ))}
      {!rows.length && <p className="text-sm text-muted-foreground">No hospital or clinic registrations yet.</p>}
    </div>
  );
};

export default HospitalsCard;
