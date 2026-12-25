import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Mic, MicOff, Video, VideoOff, PhoneOff, ShieldCheck, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import {
  HELLO_INTERVAL_MS,
  IceCandidateCache,
  OFFER_RETRY_MS,
  consultChannelConfig,
  consultChannelName,
  peerIsPresent,
  shouldIceRestart,
  shouldSendOffer,
  type ConsultRole,
} from "@/lib/consultSignaling";

// Secure in-site video consultation (free route):
// - WebRTC peer-to-peer media (DTLS-SRTP encrypted by the browser), no recording,
//   no media server, no phone numbers, no external redirect.
// - Signaling (offer/answer/ICE) travels as ephemeral Supabase Realtime broadcast
//   on a channel named by the appointment UUID; nothing is persisted.
// - Channel config is DETERMINISTIC public on both sides (see
//   src/lib/consultSignaling.ts for the private-channel INSERT-policy root
//   cause that left both sides "waiting"). Hello/offer/ICE are resent until
//   answered, so a dropped early message can no longer deadlock the call.
// - Only the patient or doctor of a CONFIRMED appointment may enter (checked
//   against the appointments/patients/doctors rows before subscribing).
// - Public STUN only (no paid TURN): most home/mobile networks connect directly;
//   strict corporate/NAT networks may fail — the UI says so honestly.

type Role = ConsultRole;
type Phase = "checking" | "denied" | "waiting" | "connecting" | "live" | "ended" | "error";

const ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

export default function ConsultRoom() {
  const { appointmentId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState("Checking your appointment…");
  const [role, setRole] = useState<Role | null>(null);
  const [peerName, setPeerName] = useState("the other participant");
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<any>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const localIceRef = useRef(new IceCandidateCache());
  const offerResendsRef = useRef(0);
  const peerPresentRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const [peerPresent, setPeerPresent] = useState(false);
  const [connState, setConnState] = useState("new");
  const roleRef = useRef<Role | null>(null);
  const cleanedRef = useRef(false);

  const cleanup = (sendBye = true) => {
    if (cleanedRef.current) return;
    cleanedRef.current = true;
    try {
      if (sendBye) channelRef.current?.send({ type: "broadcast", event: "bye", payload: {} });
    } catch { /* noop */ }
    timersRef.current.forEach((t) => window.clearInterval(t));
    timersRef.current = [];
    try { pcRef.current?.close(); } catch { /* noop */ }
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    if (channelRef.current) supabase.removeChannel(channelRef.current);
    pcRef.current = null;
    channelRef.current = null;
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/auth"); return; }
    if (!appointmentId) { setPhase("denied"); setMessage("Invalid consultation link."); return; }
    cleanedRef.current = false;
    offerResendsRef.current = 0;
    peerPresentRef.current = false;
    localIceRef.current.clear();
    pendingIceRef.current = [];
    let cancelled = false;

    (async () => {
      // 1) Verify participant + confirmed status before any signaling.
      const { data: appt, error } = await supabase
        .from("appointments")
        .select("id, doctor_id, patient_id, status, scheduled_at, visit_type")
        .eq("id", appointmentId)
        .maybeSingle();
      if (cancelled) return;
      if (error || !appt) {
        setPhase("denied");
        setMessage("This consultation was not found, or you do not have access to it.");
        return;
      }
      if (appt.status !== "confirmed") {
        setPhase("denied");
        setMessage(
          appt.status === "pending"
            ? "Your appointment is not confirmed yet. The video call opens after the doctor confirms it."
            : "This appointment is not active, so the video call is closed.",
        );
        return;
      }
      if (appt.visit_type === "clinic") {
        setPhase("denied");
        setMessage("This is a clinic-visit appointment, so there is no video call.");
        return;
      }
      const when = new Date(appt.scheduled_at).getTime();
      const now = Date.now();
      setScheduledAt(appt.scheduled_at);
      if (now < when - 60 * 60 * 1000 || now > when + 6 * 60 * 60 * 1000) {
        setPhase("denied");
        setMessage(`The video room opens 1 hour before your appointment (${format(new Date(appt.scheduled_at), "MMM d, h:mm a")}) and closes 6 hours after.`);
        return;
      }

      const [{ data: pat }, { data: doc }] = await Promise.all([
        supabase.from("patients").select("id, user_id").eq("id", appt.patient_id).maybeSingle(),
        supabase.from("doctors").select("id, user_id").eq("id", appt.doctor_id).maybeSingle(),
      ]);
      if (cancelled) return;
      const myRole: Role | null =
        doc?.user_id === user.id ? "doctor" : pat?.user_id === user.id ? "patient" : null;
      if (!myRole) {
        setPhase("denied");
        setMessage("Only the patient and doctor of this confirmed appointment can join this call.");
        return;
      }
      setRole(myRole);
      roleRef.current = myRole;

      const peerUserId = myRole === "doctor" ? pat?.user_id : doc?.user_id;
      if (peerUserId) {
        const { data: prof } = await supabase.from("profiles").select("full_name").eq("user_id", peerUserId).maybeSingle();
        if (!cancelled && prof?.full_name) setPeerName(myRole === "doctor" ? prof.full_name : `Dr. ${prof.full_name.replace(/^Dr\.?\s+/i, "")}`);
      }

      // 2) Camera/mic (browser permission).
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        if (!cancelled) {
          setPhase("error");
          setMessage("Camera/microphone permission was blocked. Please allow camera and microphone for instantclinic.online in your browser settings, then reopen this page.");
        }
        return;
      }
      if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setPhase("waiting");
      // Notify the other participant (in-app banner/bell + browser alert).
      // Fails silently until the notify_consult_join migration is applied.
      void supabase.rpc("notify_consult_join", { p_appointment_id: appointmentId }).then(() => {}, () => {});
      setMessage(myRole === "doctor" ? "Waiting for the patient to join…" : "Waiting for the doctor to join…");

      // 3) Peer connection.
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.ontrack = (e) => {
        const el = remoteVideoRef.current;
        if (!el) return;
        if (e.streams[0]) el.srcObject = e.streams[0];
        else {
          const ms = (el.srcObject as MediaStream) ?? new MediaStream();
          ms.addTrack(e.track);
          el.srcObject = ms;
        }
        void el.play().catch(() => { /* user gesture may be needed; controls stay visible */ });
      };
      pc.onconnectionstatechange = () => {
        if (cancelled) return;
        setConnState(pc.connectionState);
        console.info("[consult] connectionState", pc.connectionState, "ice", pc.iceConnectionState);
        if (pc.connectionState === "connected") { setPhase("live"); setMessage("Connected — secure call in progress."); }
        if (pc.connectionState === "connecting") setPhase((p) => (p === "live" ? p : "connecting"));
        if (pc.connectionState === "failed") {
          // Doctor escalates with an ICE-restart offer instead of dead-ending.
          if (roleRef.current === "doctor") void restartIce();
          else setMessage("Connection failed on this network — asking the doctor side to reconnect… If it does not recover, try mobile data or a different Wi-Fi and rejoin.");
        }
        if (pc.connectionState === "disconnected") setMessage("Connection interrupted — trying to reconnect…");
      };
      const log = (...args: unknown[]) => console.info("[consult]", myRole, ...args);
      const sendSignal = async (event: string, payload: Record<string, unknown>) => {
        const ch = channelRef.current;
        if (!ch) return "error";
        try {
          const res = await ch.send({ type: "broadcast", event, payload: { ...payload, from: myRole } });
          if (res !== "ok") log("send", event, "->", res);
          return res as string;
        } catch (err) {
          log("send failed", event, err);
          return "error";
        }
      };

      pc.onicecandidate = (e) => {
        if (!e.candidate) return;
        const candidate = e.candidate.toJSON();
        localIceRef.current.add(candidate);
        void sendSignal("ice", { candidate });
      };

      const resendLocalIce = () => {
        for (const candidate of localIceRef.current.list()) void sendSignal("ice", { candidate });
      };

      const flushIce = async () => {
        const queued = pendingIceRef.current.splice(0);
        for (const c of queued) { try { await pc.addIceCandidate(c); } catch { /* stale */ } }
      };

      // Doctor-only offerer (impolite); patient answers (polite). The offer is
      // RESENT every retry tick until an answer is applied — a single dropped
      // broadcast must never deadlock both sides on "waiting" again.
      const sendOffer = async (iceRestart = false) => {
        if (!shouldSendOffer({
          role: myRole,
          peerPresent: peerPresentRef.current,
          hasRemoteDescription: !!pc.remoteDescription && !iceRestart,
          connectionState: pc.connectionState,
        })) return;
        try {
          if (iceRestart || !pc.localDescription || pc.signalingState === "stable") {
            if (pc.signalingState === "have-local-offer" && !iceRestart) {
              // Resend the existing offer as-is.
            } else {
              const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
              await pc.setLocalDescription(offer);
              if (iceRestart) localIceRef.current.clear();
            }
          }
          offerResendsRef.current += 1;
          log("offer send #", offerResendsRef.current, iceRestart ? "(ice restart)" : "");
          await sendSignal("offer", { sdp: pc.localDescription });
          resendLocalIce();
          setPhase((p) => (p === "live" ? p : "connecting"));
          setMessage("Connected to the room — establishing secure call…");
        } catch (err) {
          log("offer failed", err);
        }
      };

      const restartIce = async () => {
        offerResendsRef.current = 0;
        // Allow a fresh offer even though a remote description exists.
        try { await pc.setLocalDescription(await pc.createOffer({ iceRestart: true })); } catch { /* handled below */ }
        localIceRef.current.clear();
        await sendSignal("offer", { sdp: pc.localDescription, iceRestart: true });
        setPhase((p) => (p === "live" ? p : "connecting"));
        setMessage("Reconnecting secure call…");
      };

      const markPeerPresent = (present: boolean) => {
        if (present && !peerPresentRef.current) log("peer present");
        peerPresentRef.current = present;
        if (!cancelled) setPeerPresent(present);
        if (present) void sendOffer();
      };

      // ONE deterministic public channel for both sides. No private-first
      // attempt: private subscribe succeeded but broadcast/presence sends
      // were dropped by missing realtime.messages INSERT policy, which is
      // exactly why both sides stayed on "waiting" (see consultSignaling.ts).
      const ch = supabase.channel(consultChannelName(appointmentId), consultChannelConfig(user.id));
      channelRef.current = ch;

      ch.on("presence", { event: "sync" }, () => {
        markPeerPresent(peerIsPresent(ch.presenceState(), myRole));
      })
        .on("broadcast", { event: "hello" }, ({ payload }: any) => {
          if (!payload?.from || payload.from === myRole) return;
          markPeerPresent(true);
          // Patient re-announces so a doctor who joined first (and whose
          // early ICE/offer were lost) resends; doctor answers hello with offer.
          if (myRole === "doctor") void sendOffer();
          else resendLocalIce();
        })
        .on("broadcast", { event: "offer" }, async ({ payload }: any) => {
          if (myRole !== "patient" || payload?.from !== "doctor" || !payload?.sdp) return;
          markPeerPresent(true);
          try {
            if (pc.signalingState === "have-local-offer") {
              await pc.setLocalDescription({ type: "rollback" } as RTCSessionDescriptionInit);
            }
            await pc.setRemoteDescription(payload.sdp);
            await flushIce();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            log("answer send");
            await sendSignal("answer", { sdp: pc.localDescription });
            resendLocalIce();
            setPhase((p) => (p === "live" ? p : "connecting"));
            setMessage("Connected to the room — establishing secure call…");
          } catch (err) {
            log("answer failed", err);
          }
        })
        .on("broadcast", { event: "answer" }, async ({ payload }: any) => {
          if (myRole !== "doctor" || payload?.from !== "patient" || !payload?.sdp) return;
          markPeerPresent(true);
          if (pc.signalingState === "stable" && pc.remoteDescription) return; // duplicate
          try {
            await pc.setRemoteDescription(payload.sdp);
            offerResendsRef.current = 0;
            await flushIce();
            log("answer applied");
          } catch (err) {
            log("answer apply failed", err);
          }
        })
        .on("broadcast", { event: "ice" }, async ({ payload }: any) => {
          if (!payload?.candidate || payload.from === myRole) return;
          if (!pc.remoteDescription) { pendingIceRef.current.push(payload.candidate); return; }
          try { await pc.addIceCandidate(payload.candidate); } catch { /* stale */ }
        })
        .on("broadcast", { event: "bye" }, ({ payload }: any) => {
          if (payload?.from === myRole) return;
          if (!cancelled) { setPhase("ended"); setMessage(`${peerName} left the call.`); }
        });

      const subscribed = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), 10000);
        ch.subscribe(async (status: string) => {
          log("channel", status);
          if (status === "SUBSCRIBED") {
            clearTimeout(timer);
            await ch.track({ role: myRole, user_id: user.id, joined_at: Date.now() });
            await sendSignal("hello", {});
            resolve(true);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            clearTimeout(timer);
            resolve(false);
          }
        });
      });
      if (cancelled) return;
      if (!subscribed) {
        setPhase("error");
        setMessage("Could not reach the consultation room. Please check your internet and reopen this page.");
        return;
      }

      // Heartbeat hello + offer retry until live. This is the anti-deadlock:
      // whichever side joins second is discovered within one tick, and lost
      // offers/ICE are replayed instead of waiting forever.
      const heartbeat = window.setInterval(() => {
        if (cancelled || pc.connectionState === "connected" || pc.connectionState === "closed") return;
        void ch.track({ role: myRole, user_id: user.id, joined_at: Date.now() });
        void sendSignal("hello", {});
      }, HELLO_INTERVAL_MS);
      const offerRetry = window.setInterval(() => {
        if (cancelled || pc.connectionState === "connected" || pc.connectionState === "closed") return;
        if (myRole !== "doctor" || !peerPresentRef.current) return;
        if (pc.remoteDescription && pc.connectionState !== "failed") return;
        if (shouldIceRestart(offerResendsRef.current) && pc.remoteDescription) void restartIce();
        else void sendOffer();
      }, OFFER_RETRY_MS);
      timersRef.current.push(heartbeat, offerRetry);
    })();

    return () => { cancelled = true; cleanup(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId, user?.id, authLoading]);

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMuted(!track.enabled); }
  };
  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = !track.enabled; setCamOff(!track.enabled); }
  };
  const endCall = () => {
    cleanup(true);
    setPhase("ended");
    setMessage("Call ended. Your prescription and records stay in your dashboard.");
  };
  const back = () => navigate(role === "doctor" ? "/doctor" : "/patient");

  return (
    <div className="min-h-[100dvh] bg-neutral-950 text-white flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3">
        <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={back} aria-label="Back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="min-w-0">
          <div className="font-semibold truncate">InstantClinic Video Consultation</div>
          <div className="text-xs text-white/70 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Secure in-site call · no recording
            {scheduledAt && <> · {format(new Date(scheduledAt), "MMM d, h:mm a")}</>}
          </div>
        </div>
      </div>

      <div className="relative flex-1 mx-3 mb-3 rounded-3xl overflow-hidden bg-neutral-900">
        <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
        {phase !== "live" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-3">
            {(phase === "checking" || phase === "waiting" || phase === "connecting") && (
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            )}
            <p className="text-base font-medium">{message}</p>
            {phase === "waiting" && !peerPresent && <p className="text-sm text-white/60">Keep this page open. {peerName} will appear here automatically.</p>}
            {(phase === "waiting" || phase === "connecting") && peerPresent && (
              <p className="text-sm text-emerald-300">{peerName} joined — connecting secure call…</p>
            )}
            {(phase === "waiting" || phase === "connecting") && (
              <p className="text-[11px] text-white/40">Room: {peerPresent ? "both joined" : "waiting for peer"} · Connection: {connState}</p>
            )}
            {(phase === "denied" || phase === "error" || phase === "ended") && (
              <Button variant="hero" className="rounded-full" onClick={back}>Back to dashboard</Button>
            )}
          </div>
        )}
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-4 right-4 w-28 sm:w-40 aspect-[3/4] sm:aspect-video object-cover rounded-2xl border-2 border-white/40 bg-black"
        />
        {phase === "live" && (
          <div className="absolute top-4 left-4 bg-black/50 rounded-full px-3 py-1 text-xs">{peerName}</div>
        )}
      </div>

      {(phase === "waiting" || phase === "connecting" || phase === "live") && (
        <div className="flex items-center justify-center gap-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <Button size="icon" variant="secondary" className="rounded-full w-14 h-14" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
            {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>
          <Button size="icon" className="rounded-full w-16 h-16 bg-red-600 hover:bg-red-500 text-white" onClick={endCall} aria-label="End call">
            <PhoneOff className="w-7 h-7" />
          </Button>
          <Button size="icon" variant="secondary" className="rounded-full w-14 h-14" onClick={toggleCam} aria-label={camOff ? "Turn camera on" : "Turn camera off"}>
            {camOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </Button>
        </div>
      )}
      {phase === "live" && <div className="sr-only"><Video className="w-4 h-4" /> Live</div>}
    </div>
  );
}
