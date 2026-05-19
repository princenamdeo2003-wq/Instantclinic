import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";

declare global {
  interface Window {
    JitsiMeetExternalAPI?: any;
  }
}

const loadJitsiScript = () =>
  new Promise<void>((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const existing = document.getElementById("jitsi-external-api");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Jitsi")));
      return;
    }
    const s = document.createElement("script");
    s.id = "jitsi-external-api";
    s.src = "https://meet.jit.si/external_api.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Jitsi"));
    document.body.appendChild(s);
  });

const VideoCall = () => {
  const { room } = useParams<{ room: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>(params.get("name") || "Guest");

  useEffect(() => {
    applySeo({
      title: "Video consultation — Instant Clinic",
      description: "Private, secure video consultation with your doctor on Instant Clinic.",
      canonical: `https://www.instantclinic.online/call/${room ?? ""}`,
      robots: "noindex, nofollow",
    });
  }, [room]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data?.full_name) setDisplayName(data.full_name);
    })();
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (!room || !containerRef.current) return;

    (async () => {
      try {
        await loadJitsiScript();
        if (cancelled || !containerRef.current) return;

        const api = new window.JitsiMeetExternalAPI("meet.jit.si", {
          roomName: room,
          parentNode: containerRef.current,
          width: "100%",
          height: "100%",
          userInfo: { displayName },
          configOverwrite: {
            prejoinPageEnabled: false,
            disableDeepLinking: true,
            startWithAudioMuted: false,
            startWithVideoMuted: false,
          },
          interfaceConfigOverwrite: {
            MOBILE_APP_PROMO: false,
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
          },
        });

        api.addEventListener("readyToClose", () => {
          navigate(-1);
        });

        apiRef.current = api;
        setLoading(false);
      } catch (e: any) {
        setError(e?.message ?? "Could not start video call");
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      try { apiRef.current?.dispose(); } catch {}
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, displayName]);

  return (
    <div className="fixed inset-0 bg-background flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" /> Leave call
        </Button>
        <div className="text-sm text-muted-foreground truncate">Instant Clinic · Secure consultation</div>
      </div>
      <div className="relative flex-1 bg-black">
        {loading && (
          <div className="absolute inset-0 grid place-items-center text-white">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <div className="text-sm opacity-80">Connecting to video room…</div>
            </div>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            <div>
              <div className="text-lg font-semibold mb-2">Couldn't start the call</div>
              <div className="text-sm opacity-80 mb-4">{error}</div>
              <Button onClick={() => location.reload()}>Try again</Button>
            </div>
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
};

export default VideoCall;
