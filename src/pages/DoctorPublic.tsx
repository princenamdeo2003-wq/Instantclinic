import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Stethoscope, MapPin, IndianRupee, ArrowRight, QrCode, Copy } from "lucide-react";
import { toast } from "sonner";

const DoctorPublic = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data: doc } = await supabase
        .from("doctors")
        .select("*")
        .eq("id", id)
        .eq("status", "approved")
        .maybeSingle();
      if (doc) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", doc.user_id)
          .maybeSingle();
        const merged = { ...doc, profile: prof };
        setDoctor(merged);
        if (prof?.full_name) {
          document.title = `Dr. ${prof.full_name} — Instant Clinic`;
        }
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-soft p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">Doctor not found</h1>
          <p className="text-muted-foreground text-sm mb-6">
            This profile may be pending approval or no longer available.
          </p>
          <Link to="/"><Button variant="hero">Back to home</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-soft py-12 lg:py-20">
      <div className="container max-w-3xl">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">
          ← Instant Clinic
        </Link>
        <Card className="p-8 lg:p-10">
          <div className="flex items-start gap-5">
            <Avatar className="w-20 h-20 lg:w-24 lg:h-24 ring-2 ring-border shadow-soft shrink-0">
              {doctor.photo_url && <AvatarImage src={doctor.photo_url} alt={`Dr. ${doctor.profile?.full_name}`} className="object-cover" />}
              <AvatarFallback className="bg-gradient-hero text-primary-foreground">
                <Stethoscope className="w-7 h-7" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight">
                Dr. {doctor.profile?.full_name}
              </h1>
              {doctor.specialty && (
                <div className="text-primary font-medium mt-1">{doctor.specialty}</div>
              )}
              <div className="text-sm text-muted-foreground mt-1">{doctor.qualifications}</div>
              <Badge className="mt-3 bg-primary text-primary-foreground">✓ Verified by Instant Clinic</Badge>
            </div>
          </div>

          {doctor.bio && (
            <div className="mt-8">
              <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">About</h2>
              <p className="text-foreground/90 leading-relaxed">{doctor.bio}</p>
            </div>
          )}

          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-muted/50">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Reg. number</div>
              <div className="font-semibold">{doctor.registration_no}</div>
            </div>
            <div className="p-4 rounded-2xl bg-muted/50">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Consultation fee</div>
              <div className="font-semibold flex items-center">
                <IndianRupee className="w-4 h-4" />
                {Number(doctor.consultation_fee || 0).toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {doctor.address && (
            <div className="mt-4 p-4 rounded-2xl bg-muted/50 flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" />
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Clinic address</div>
                <div className="text-sm">{doctor.address}</div>
              </div>
            </div>
          )}

          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/auth" className="flex-1 min-w-[200px]">
              <Button variant="hero" size="lg" className="w-full rounded-full">
                Book appointment <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/">
              <Button variant="soft" size="lg" className="rounded-full">
                Learn more
              </Button>
            </Link>
          </div>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Sign in or sign up as a patient to book a video consultation.
        </p>
      </div>
    </main>
  );
};

export default DoctorPublic;
