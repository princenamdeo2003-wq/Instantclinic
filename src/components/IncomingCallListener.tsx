import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Phone, PhoneOff, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type IncomingPayload = {
  room: string;
  doctorName?: string;
  doctorPhoto?: string;
  appointmentId?: string;
};

const RINGTONE_URL =
  "data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="; // silent fallback

const IncomingCallListener = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [incoming, setIncoming] = useState<IncomingPayload | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel(`incoming-calls:${user.id}`, {
      config: { broadcast: { ack: false, self: false } },
    });
    channel.on("broadcast", { event: "ringing" }, (msg) => {
      const payload = (msg.payload || {}) as IncomingPayload;
      if (!payload.room) return;
      // Don't ring if user is already on the call screen for this room
      if (location.pathname === `/call/${encodeURIComponent(payload.room)}`) return;
      setIncoming(payload);
    });
    channel.on("broadcast", { event: "cancelled" }, () => setIncoming(null));
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, location.pathname]);

  // Play ringtone + vibrate while incoming
  useEffect(() => {
    if (!incoming) {
      try { audioRef.current?.pause(); } catch {}
      return;
    }
    const a = new Audio(RINGTONE_URL);
    a.loop = true;
    a.volume = 1;
    audioRef.current = a;
    a.play().catch(() => { /* autoplay blocked */ });
    const vib = window.setInterval(() => {
      if ("vibrate" in navigator) navigator.vibrate?.([400, 200, 400]);
    }, 1500);
    // Auto-dismiss after 45s
    const timeout = window.setTimeout(() => setIncoming(null), 45_000);
    return () => {
      try { a.pause(); } catch {}
      window.clearInterval(vib);
      window.clearTimeout(timeout);
    };
  }, [incoming]);

  if (!incoming) return null;

  const accept = () => {
    const room = incoming.room;
    // iOS Safari: request camera/mic synchronously inside the click gesture,
    // BEFORE any await/navigation, otherwise the permission prompt is suppressed
    // and Jitsi fails to connect on the patient's phone.
    try {
      const p = navigator.mediaDevices?.getUserMedia?.({ audio: true, video: true });
      p?.then((stream) => {
        // Keep stream briefly to satisfy iOS gesture, then release for Jitsi.
        setTimeout(() => stream.getTracks().forEach((t) => t.stop()), 250);
      }).catch(() => { /* user denied — Jitsi will reprompt */ });
    } catch { /* ignore */ }
    setIncoming(null);
    navigate(`/call/${encodeURIComponent(room)}`);
  };
  const decline = () => setIncoming(null);

  const initial = (incoming.doctorName?.trim()?.[0] || "D").toUpperCase();

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-between py-12 px-6 animate-in fade-in">
      <div className="text-center text-white/80 text-sm uppercase tracking-widest">
        Incoming video consultation
      </div>

      <div className="flex flex-col items-center gap-5 text-white">
        <div className="relative">
          <span className="absolute inset-0 rounded-full bg-primary/40 animate-ping" />
          <span className="absolute -inset-3 rounded-full bg-primary/20 animate-ping [animation-delay:300ms]" />
          <div className="relative w-28 h-28 rounded-full overflow-hidden bg-primary text-primary-foreground grid place-items-center text-4xl font-semibold ring-4 ring-white/20">
            {incoming.doctorPhoto ? (
              <img src={incoming.doctorPhoto} alt="" className="w-full h-full object-cover" />
            ) : (
              initial
            )}
          </div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-semibold">
            Dr. {incoming.doctorName ?? "Your doctor"}
          </div>
          <div className="text-sm opacity-80 mt-1 flex items-center justify-center gap-1.5">
            <Video className="w-3.5 h-3.5" /> is calling you on Instant Clinic
          </div>
        </div>
      </div>

      <div className="flex items-center gap-10">
        <button
          onClick={decline}
          aria-label="Decline call"
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white grid place-items-center shadow-lg active:scale-95 transition"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
        <button
          onClick={accept}
          aria-label="Accept call"
          className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-700 text-white grid place-items-center shadow-lg active:scale-95 transition animate-pulse"
        >
          <Phone className="w-7 h-7" />
        </button>
      </div>

      <div className="flex flex-col items-center gap-2 text-white/70 text-xs">
        <span>Tap green to join · red to decline</span>
        <Button variant="ghost" size="sm" className="text-white/80 hover:text-white" onClick={decline}>
          Dismiss
        </Button>
      </div>
    </div>
  );
};

export default IncomingCallListener;
