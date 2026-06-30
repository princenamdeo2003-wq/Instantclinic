import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Copy, RefreshCw, Share2, PhoneOff, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { applySeo } from "@/lib/seo";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

declare global {
  interface Window {
    JitsiMeetExternalAPI?: any;
  }
}

const loadJitsiScript = () =>
  new Promise<void>((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const existing = document.getElementById("jitsi-external-api") as HTMLScriptElement | null;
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

// Best-effort pre-warm of camera/mic so the browser permission prompt happens
// before Jitsi mounts — makes the call feel instant.
const prewarmDevices = async () => {
  try {
    if (!navigator.mediaDevices?.getUserMedia) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    stream.getTracks().forEach((t) => t.stop());
  } catch {
    // user may deny — Jitsi will re-prompt and handle gracefully
  }
};

const VideoCall = () => {
  const { room } = useParams<{ room: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, roles } = useAuth();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);

  const toggleAudio = () => {
    try {
      apiRef.current?.executeCommand?.("toggleAudio");
      setAudioMuted((m) => !m); // optimistic; event will reconcile
    } catch {}
  };
  const toggleVideo = () => {
    try {
      apiRef.current?.executeCommand?.("toggleVideo");
      setVideoMuted((m) => !m);
    } catch {}
  };

  const dashboardPath = roles?.includes("admin")
    ? "/admin"
    : roles?.includes("doctor")
    ? "/doctor"
    : roles?.includes("patient")
    ? "/patient"
    : "/";

  const endCall = () => {
    try { apiRef.current?.executeCommand?.("hangup"); } catch {}
    try { apiRef.current?.dispose(); } catch {}
    apiRef.current = null;
    if (reconnectTimerRef.current) { window.clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    setReconnecting(false);
    setConfirmEnd(false);
    navigate(dashboardPath, { replace: true });
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<any>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>(params.get("name") || "Guest");
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState(0);
  const [participants, setParticipants] = useState(1);
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [reconnecting, setReconnecting] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const reconnectTimerRef = useRef<number | null>(null);


  useEffect(() => {
    if (!callStartedAt) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - callStartedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [callStartedAt]);

  const formatDuration = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  };

  useEffect(() => {
    applySeo({
      title: "Video consultation — Instant Clinic",
      description: "Private, secure video consultation with your doctor on Instant Clinic.",
      canonical: `https://www.instantclinic.online/call/${room ?? ""}`,
      robots: "noindex, nofollow",
    });
  }, [room]);

  useEffect(() => {
    if (!confirmEnd) return;
    const timer = setTimeout(() => cancelBtnRef.current?.focus(), 10);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setConfirmEnd(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [confirmEnd]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data?.full_name) setDisplayName(data.full_name);
      if (data?.email) setEmail(data.email);
    })();
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (!room || !containerRef.current) return;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        await Promise.all([loadJitsiScript(), prewarmDevices()]);
        if (cancelled || !containerRef.current) return;

        // Pre-seed Jitsi's local settings so it never prompts for a name/email.
        try {
          const prev = JSON.parse(localStorage.getItem("features/base/settings") || "{}");
          localStorage.setItem(
            "features/base/settings",
            JSON.stringify({
              ...prev,
              displayName,
              email: email ?? prev.email,
            }),
          );
        } catch { /* ignore */ }

        const api = new window.JitsiMeetExternalAPI("meet.jit.si", {
          roomName: room,
          parentNode: containerRef.current,
          width: "100%",
          height: "100%",
          userInfo: { displayName, email },
          configOverwrite: {
            prejoinPageEnabled: false,
            prejoinConfig: { enabled: false },
            disableDeepLinking: true,
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            enableLobbyChat: false,
            enableWelcomePage: false,
            enableClosePage: false,
            requireDisplayName: false,
            enableInsecureRoomNameWarning: false,
            disableProfile: true,
            readOnlyName: true,
            p2p: { enabled: true },
            disableModeratorIndicator: true,
            subject: "Instant Clinic consultation",
            toolbarButtons: [
              "microphone", "camera", "desktop", "fullscreen", "hangup",
              "chat", "raisehand", "tileview", "settings", "videoquality",
              "filmstrip", "select-background",
            ],
          },
          interfaceConfigOverwrite: {
            MOBILE_APP_PROMO: false,
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            SHOW_BRAND_WATERMARK: false,
            DEFAULT_BACKGROUND: "#000000",
            DISABLE_VIDEO_BACKGROUND: false,
            TOOLBAR_ALWAYS_VISIBLE: false,
          },
        });


        const scheduleRejoin = (reason?: string) => {
          if (cancelled) return;
          setReconnecting(true);
          setReconnectAttempts((n) => {
            const next = n + 1;
            if (reason) toast.message(`Reconnecting${next > 1 ? ` (attempt ${next})` : ""}…`);
            return next;
          });
          if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = window.setTimeout(() => {
            try { apiRef.current?.dispose(); } catch {}
            apiRef.current = null;
            setReloadKey((k) => k + 1);
          }, 1500);
        };

        api.addEventListener("readyToClose", () => navigate(-1));
        api.addEventListener("videoConferenceJoined", () => {
          setLoading(false);
          setReconnecting(false);
          if (reconnectAttempts > 0) {
            toast.success("Reconnected");
            setReconnectAttempts(0);
          }
          setParticipants(api.getNumberOfParticipants?.() ?? 1);
          setCallStartedAt((prev) => prev ?? Date.now());
        });
        api.addEventListener("videoConferenceLeft", () => {
          // If we leave unexpectedly (not via End-call), try to rejoin.
          if (!cancelled && apiRef.current) scheduleRejoin("left");
        });
        api.addEventListener("participantJoined", () => {
          setParticipants(api.getNumberOfParticipants?.() ?? 1);
          toast.success("Participant joined");
        });
        api.addEventListener("participantLeft", () => {
          setParticipants(api.getNumberOfParticipants?.() ?? 1);
        });
        api.addEventListener("audioMuteStatusChanged", (e: any) => {
          setAudioMuted(!!e?.muted);
        });
        api.addEventListener("videoMuteStatusChanged", (e: any) => {
          setVideoMuted(!!e?.muted);
        });
        // Connection/quality signals — surface a reconnecting state.
        api.addEventListener("suspendDetected", () => scheduleRejoin("suspend"));
        api.addEventListener("connectionFailed", () => scheduleRejoin("connection"));
        api.addEventListener("conferenceFailed", () => scheduleRejoin("conference"));
        api.addEventListener("dataChannelClosed", () => setReconnecting(true));
        api.addEventListener("dataChannelOpened", () => setReconnecting(false));

        apiRef.current = api;
        // Safety: clear loader even if join event doesn't fire promptly
        setTimeout(() => setLoading(false), 4000);
      } catch (e: any) {
        setError(e?.message ?? "Could not start video call");
        setLoading(false);
        // Auto-retry on transient script/network failure
        if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = window.setTimeout(() => {
          if (!cancelled) setReloadKey((k) => k + 1);
        }, 3000);
      }
    })();

    // Rejoin when the browser regains connectivity.
    const onOnline = () => {
      if (cancelled) return;
      setReconnecting(true);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(() => {
        try { apiRef.current?.dispose(); } catch {}
        apiRef.current = null;
        setReloadKey((k) => k + 1);
      }, 500);
    };
    const onOffline = () => setReconnecting(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      try { apiRef.current?.dispose(); } catch {}
      apiRef.current = null;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, displayName, email, reloadKey]);

  const copyInvite = async () => {
    try {
      const url = `${window.location.origin}/call/${encodeURIComponent(room ?? "")}`;
      await navigator.clipboard.writeText(url);
      toast.success("Invite link copied");
    } catch {
      toast.error("Couldn't copy link");
    }
  };

  const shareInvite = async () => {
    const url = `${window.location.origin}/call/${encodeURIComponent(room ?? "")}`;
    if ((navigator as any).share) {
      try {
        await (navigator as any).share({ title: "Join my Instant Clinic consultation", url });
        return;
      } catch { /* user cancelled */ }
    }
    copyInvite();
  };

  return (
    <div className="fixed inset-0 bg-background flex flex-col">
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="flex items-center gap-2 min-w-0">
          {reconnecting && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-medium"
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              Reconnecting{reconnectAttempts > 1 ? ` · #${reconnectAttempts}` : ""}…
            </div>
          )}

          {callStartedAt && (
            <div
              className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-medium tabular-nums"
              aria-label="Call duration"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              {formatDuration(elapsed)}
            </div>
          )}
          <div className="hidden sm:block text-sm text-muted-foreground truncate">
            Instant Clinic · {participants} in room
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={shareInvite} title="Share invite">
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">Share</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={copyInvite} title="Copy invite link">
            <Copy className="w-4 h-4" />
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmEnd(true)}
            title="End call"
            className="ml-1"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">End call</span>
          </Button>
        </div>
      </div>
      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            cancelBtnRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <PhoneOff className="w-5 h-5" />
              End the consultation?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                You are about to leave the video call. This will disconnect you and end the consultation for everyone in the room.
              </p>
              {callStartedAt && (
                <p className="text-foreground font-medium">
                  Call duration so far: {formatDuration(elapsed)}
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelBtnRef} onClick={() => setConfirmEnd(false)}>
              Stay in call
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={endCall}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <PhoneOff className="w-4 h-4 mr-1" /> End call
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <div className="relative flex-1 bg-black">
        {loading && (
          <div className="absolute inset-0 grid place-items-center text-white z-10 pointer-events-none">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <div className="text-sm opacity-80">Connecting to your secure room…</div>
            </div>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white z-20">
            <div>
              <div className="text-lg font-semibold mb-2">Couldn't start the call</div>
              <div className="text-sm opacity-80 mb-4">{error}</div>
              <Button onClick={() => setReloadKey((k) => k + 1)}>
                <RefreshCw className="w-4 h-4" /> Try again
              </Button>
            </div>
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
        {!loading && !error && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 z-20 flex items-center gap-2 sm:gap-3 px-3 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/10 shadow-lg">
            <button
              onClick={toggleAudio}
              aria-pressed={audioMuted}
              aria-label={audioMuted ? "Unmute microphone" : "Mute microphone"}
              title={audioMuted ? "Unmute" : "Mute"}
              className={`relative w-12 h-12 rounded-full grid place-items-center transition-colors ${
                audioMuted
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-white/15 hover:bg-white/25 text-white"
              }`}
            >
              {audioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span
                className={`absolute -bottom-1 right-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  audioMuted ? "bg-red-600 text-white" : "bg-emerald-500 text-white"
                }`}
              >
                {audioMuted ? "OFF" : "ON"}
              </span>
            </button>
            <button
              onClick={toggleVideo}
              aria-pressed={videoMuted}
              aria-label={videoMuted ? "Turn camera on" : "Turn camera off"}
              title={videoMuted ? "Camera on" : "Camera off"}
              className={`relative w-12 h-12 rounded-full grid place-items-center transition-colors ${
                videoMuted
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-white/15 hover:bg-white/25 text-white"
              }`}
            >
              {videoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              <span
                className={`absolute -bottom-1 right-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  videoMuted ? "bg-red-600 text-white" : "bg-emerald-500 text-white"
                }`}
              >
                {videoMuted ? "OFF" : "ON"}
              </span>
            </button>
            <button
              onClick={() => setConfirmEnd(true)}
              aria-label="End call"
              title="End call"
              className="w-12 h-12 rounded-full grid place-items-center bg-red-600 hover:bg-red-700 text-white shadow-md"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoCall;
