import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MapPin, Stethoscope, ArrowRight } from "lucide-react";

type DoctorRow = {
  id: string;
  user_id: string;
  specialty: string | null;
  address: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  qualifications: string;
};

const FeaturedDoctors = () => {
  const [doctors, setDoctors] = useState<(DoctorRow & { full_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: docs } = await supabase
        .from("doctors")
        .select("id, user_id, specialty, address, photo_url, consultation_fee, qualifications")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(6);
      const list = docs ?? [];
      const userIds = Array.from(new Set(list.map((d) => d.user_id)));
      let nameMap: Record<string, string> = {};
      if (userIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);
        (profs ?? []).forEach((p) => { if (p.full_name) nameMap[p.user_id] = p.full_name; });
      }
      setDoctors(list.map((d) => ({ ...d, full_name: nameMap[d.user_id] })));
      setLoading(false);
    })();
  }, []);

  if (!loading && doctors.length === 0) return null;

  return (
    <section className="py-20 md:py-28 bg-secondary/30">
      <div className="container">
        <div className="max-w-2xl mb-10">
          <div className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Our network</div>
          <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight">
            Meet our verified doctors
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Licensed specialists ready to consult with you online or at their clinic.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {(loading ? Array.from({ length: 3 }) : doctors).map((d: any, i) => (
            <Card key={d?.id ?? i} className="p-6 hover:shadow-lg transition-shadow">
              {loading ? (
                <div className="animate-pulse space-y-3">
                  <div className="w-16 h-16 rounded-full bg-muted" />
                  <div className="h-4 bg-muted rounded w-2/3" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-4">
                    <Avatar className="w-16 h-16 border-2 border-background shadow">
                      <AvatarImage src={d.photo_url ?? undefined} alt={d.full_name ?? "Doctor"} />
                      <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                        <Stethoscope className="w-6 h-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate">Dr. {d.full_name ?? "Verified doctor"}</div>
                      {d.specialty && (
                        <div className="text-sm text-primary font-medium truncate">{d.specialty}</div>
                      )}
                      <div className="text-xs text-muted-foreground truncate">{d.qualifications}</div>
                    </div>
                  </div>
                  {d.address && (
                    <div className="mt-4 text-sm text-muted-foreground flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{d.address}</span>
                    </div>
                  )}
                  <div className="mt-5 flex items-center justify-between">
                    <div className="text-sm">
                      {d.consultation_fee && d.consultation_fee > 0 ? (
                        <><span className="text-muted-foreground">Fee </span><span className="font-semibold">₹{Number(d.consultation_fee).toLocaleString("en-IN")}</span></>
                      ) : (
                        <span className="text-muted-foreground">Consultation</span>
                      )}
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/d/${d.id}`}>View <ArrowRight className="w-4 h-4" /></Link>
                    </Button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedDoctors;
