import { drName } from "@/lib/doctorName";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { format } from "date-fns";
import { CheckCircle2, Calendar, Clock, Video, Building2, MapPin, MessageCircle, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { waDigits, waLink } from "@/lib/whatsapp";
import { fetchDoctorContact } from "@/lib/doctorContact";

type Details = {
  id: string;
  scheduled_at: string;
  status: string;
  visit_type: string | null;
  reason: string | null;
  doctorName: string | null;
  specialty: string | null;
  address: string | null;
  mapUrl: string | null;
  fee: number | null;
  waDigits: string | null;
};

const BookingConfirmed = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appt, setAppt] = useState<Details | null>(null);

  useEffect(() => {
    applySeo({
      title: "Appointment confirmed | InstantClinic",
      description: "Your appointment details and link to start your telemedicine visit.",
      robots: "noindex, nofollow",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!id) { setLoading(false); return; }
      const { data: a } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, visit_type, reason, doctor_id")
        .eq("id", id)
        .maybeSingle();
      if (cancelled) return;
      if (!a) { setAppt(null); setLoading(false); return; }

      const { data: d } = await supabase
        .from("doctors")
        .select("id, specialty, user_id, address, clinic_map_url, consultation_fee")
        .eq("id", (a as any).doctor_id)
        .maybeSingle();

      // WhatsApp only via RPC: returned solely for confirmed/completed bookings.
      const contact = d ? await fetchDoctorContact((a as any).doctor_id) : null;
      let name: string | null = null;
      let phone: string | null = contact?.profile_phone ?? null;
      if (d?.user_id) {
        const { data: p } = await supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("user_id", d.user_id)
          .maybeSingle();
        name = p?.full_name ?? null;
        phone = phone ?? ((p as any)?.phone ?? null);
      }

      if (cancelled) return;
      setAppt({
        id: (a as any).id,
        scheduled_at: (a as any).scheduled_at,
        status: (a as any).status,
        visit_type: (a as any).visit_type,
        reason: (a as any).reason,
        doctorName: name,
        specialty: d?.specialty ?? null,
        address: (d as any)?.address ?? null,
        mapUrl: (d as any)?.clinic_map_url ?? null,
        fee: (d as any)?.consultation_fee ?? null,
        waDigits: waDigits(contact?.whatsapp_phone, phone),
      });
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  const isOnline = appt?.visit_type !== "clinic";
  const confirmed = appt?.status === "confirmed";
  const callHref = confirmed && appt?.waDigits
    ? waLink(appt.waDigits, `Hi ${drName(appt.doctorName ?? "")}, I'm ready for my InstantClinic video consultation.`)
    : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 pt-32 pb-10 max-w-2xl">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading your appointment…
          </div>
        ) : !appt ? (
          <Card className="p-8 text-center space-y-4">
            <h1 className="text-2xl font-bold">Appointment not found</h1>
            <p className="text-muted-foreground text-sm">We couldn't load this booking. Check your appointments list.</p>
            <Button onClick={() => navigate("/patient/appointments")}>Go to my appointments</Button>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 grid place-items-center">
                <CheckCircle2 className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold">Booking request sent</h1>
              <p className="text-sm text-muted-foreground">
                {confirmed
                  ? "Your appointment is confirmed. You can start the visit at your scheduled time."
                  : drName(appt.doctorName ?? "your doctor") + " will confirm shortly. You'll be notified as soon as it's confirmed."}
              </p>
            </div>

            <Card className="p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Doctor</span>
                <span className="font-medium text-right">{drName(appt.doctorName ?? "—")}{appt.specialty ? ` · ${appt.specialty}` : ""}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Date</span>
                <span className="font-medium text-right">{format(new Date(appt.scheduled_at), "EEEE, d MMMM yyyy")}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Time</span>
                <span className="font-medium text-right">{format(new Date(appt.scheduled_at), "h:mm a")}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Visit type</span>
                <Badge variant="outline" className="gap-1">
                  {isOnline ? <><Video className="w-3 h-3" /> Online video</> : <><Building2 className="w-3 h-3" /> Clinic visit</>}
                </Badge>
              </div>
              {!isOnline && appt.address && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Clinic</span>
                  <span className="font-medium text-right max-w-[60%]">
                    {appt.address}
                    {appt.mapUrl && (
                      <>
                        {" "}
                        <a href={appt.mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">Map</a>
                      </>
                    )}
                  </span>
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                <span className="text-muted-foreground">Reason</span>
                <span className={`text-right max-w-[60%] ${appt.reason ? "font-medium" : "text-muted-foreground"}`}>{appt.reason || "Not specified"}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t pt-3 text-base">
                <span className="font-medium">Consultation fee</span>
                <span className="font-semibold">₹{Number(appt.fee || 0).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Status</span>
                {confirmed
                  ? <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>
                  : <Badge variant="secondary">Awaiting doctor confirmation</Badge>}
              </div>
            </Card>

            {isOnline && (
              <Card className="p-5 space-y-3">
                <h2 className="font-semibold flex items-center gap-2"><Video className="w-4 h-4 text-primary" /> Start your telemedicine visit</h2>
                {confirmed ? (
                  <>
                    <Link to={`/consult/${appt.id}`} className="block">
                      <Button className="w-full" variant="hero" size="lg">
                        <Video className="w-4 h-4" /> Join Video Call on InstantClinic
                      </Button>
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Join at your scheduled time from this page or your appointments. The call happens securely inside InstantClinic — no WhatsApp, no number sharing. Keep your reports handy.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    The Join Video Call button activates as soon as the doctor confirms your appointment.
                  </p>
                )}
              </Card>
            )}

            <div className="flex flex-wrap gap-2 justify-center">
              <Link to={`/patient/appointments?chat=${appt.id}`}>
                <Button variant="outline"><MessageCircle className="w-4 h-4" /> Message the doctor</Button>
              </Link>
              <Link to="/patient/appointments">
                <Button variant="soft"><FileText className="w-4 h-4" /> View my appointments</Button>
              </Link>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default BookingConfirmed;
