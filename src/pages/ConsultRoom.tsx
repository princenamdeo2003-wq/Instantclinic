import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Mic, MicOff, Video, VideoOff, PhoneOff, ShieldCheck, ArrowLeft, PhoneCall } from "lucide-react";
import { ConsentGate, NotForEmergenciesNote } from "@/components/ConsentGate";
import { EMPTY_CONSENT, isConsentComplete, recordConsent, type ConsentState } from "@/lib/consent";
import { format } from "date-fns";
import {
  HELLO_INTERVAL_MS,
  IceCandidateCache,
  OFFER_RETRY_MS,
  consultChannelConfig,
  consultChannelName,
  isPolitePeer,
  isValidDescription,
  peerPresentByUser,
  serializeDescription,
  shouldFallbackOffer,
  shouldResendOffer,
  chooseVideoBitrate,
  PC_CONFIG,
  LOW_BW_MEDIA,
  AUDIO_MAX_BITRATE,
  RECREATE_PC_MS,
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
type Phase = "checking" | "lobby" | "denied" | "waiting" | "connecting" | "live" | "ended" | "error";

// TURN (relay for strict NAT / rural CGNAT) is env-configurable: set
// VITE_TURN_URLS / VITE_TURN_USERNAME / VITE_TURN_CREDENTIAL (Metered free
// tier or Cloudflare TURN). Without it, multiple public STUN servers are used.
const TURN_ENV = {
  urls: import.meta.env.VITE_TURN_URLS as string | undefined,
  username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
  credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
};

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
  // Pre-join lobby: camera/mic are only requested after the participant
  // ticks consent and explicitly taps "Join call" (no auto-join on mount).
  const [joined, setJoined] = useState(false);
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT);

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
  const [diag, setDiag] = useState("");
  const [showDiag, setShowDiag] = useState(false);
  const [lowNet, setLowNet] = useState(false);
  const roleRef = useRef<Role | null>(null);
  const cleanedRef = useRef(false);
  const diagRef = useRef({ offersSent: 0, offersRecv: 0, answersSent: 0, answersRecv: 0, iceSent: 0, iceRecv: 0, lastError: "" });
  const peerSinceRef = useRef<number | null>(null);
  const offerSeenRef = useRef(false);
  const makingOfferRef = useRef(false);
  const lastRecreateRef = useRef(0);
  const lastOfferAtRef = useRef(0);
  const storedAnswerRef = useRef<{ type: RTCSdpType; sdp: string } | null>(null);
  const answerResendsRef = useRef(0);
  const seenRemoteIceRef = useRef(new Set<string>());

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
    offerSeenRef.current = false;
    peerSinceRef.current = null;
    diagRef.current = { offersSent: 0, offersRecv: 0, answersSent: 0, answersRecv: 0, iceSent: 0, iceRecv: 0, lastError: "" };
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

      // 2) Pre-join lobby: explicit Join + consent before any camera/mic
      // access or signaling. The effect re-runs once `joined` flips.
      if (!joined) {
        if (!cancelled) {
          setPhase("lobby");
          setMessage("Ready to join your consultation?");
        }
        return;
      }

      // 3) Camera/mic (browser permission).
      let stream: MediaStream;
      try {
        try { stream = await navigator.mediaDevices.getUserMedia(LOW_BW_MEDIA); }
        catch { stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false }); setLowNet(true); }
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
      void (supabase.rpc as any)("notify_consult_join", { p_appointment_id: appointmentId }).then(() => {}, () => {});
      setMessage(myRole === "doctor" ? "Waiting for the patient to join…" : "Waiting for the doctor to join…");

      // 4) Peer connection + negotiation.
      // Robustness (2026-12-25, second stuck report "both joined,
      // Connection: new"): SDP is sent as PLAIN {type,sdp} strings (never a
      // live RTCSessionDescription object), signals are accepted from the
      // other user id whatever role each side resolved, the patient offers
      // as fallback if no doctor offer is seen in 6s, and a stuck PC is
      // recreated. Diagnostics are shown on screen, errors are not swallowed.
      const polite = peerUserId ? isPolitePeer(user.id, peerUserId) : myRole === "patient";
      const log = (...args: unknown[]) => console.info("[consult]", myRole, ...args);
      const updateDiag = () => {
        const pc = pcRef.current; const d = diagRef.current;
        if (!cancelled) setDiag(
          `You: ${myRole} · Peer: ${peerPresentRef.current ? "joined" : "waiting"} · Signal: ${pc?.signalingState ?? "-"} · ICE: ${pc?.iceConnectionState ?? "-"} · Offer ↑${d.offersSent} ↓${d.offersRecv} · Answer ↑${d.answersSent} ↓${d.answersRecv} · ICE ↑${d.iceSent} ↓${d.iceRecv}${d.lastError ? ` · Err: ${d.lastError}` : ""}`,
        );
      };
      const noteError = (where: string, err: unknown) => {
        diagRef.current.lastError = `${where}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 120);
        log(where, err); updateDiag();
      };

      const sendSignal = async (event: string, payload: Record<string, unknown>) => {
        const ch = channelRef.current;
        if (!ch) return "error";
        try {
          const res = await ch.send({ type: "broadcast", event, payload: { ...payload, from: myRole, fromUserId: user.id } });
          if (res !== "ok") { log("send", event, "->", res); diagRef.current.lastError = `send ${event}: ${res}`; updateDiag(); }
          return res as string;
        } catch (err) { noteError(`send ${event}`, err); return "error"; }
      };

      const resendLocalIce = () => {
        for (const candidate of localIceRef.current.list()) void sendSignal("ice", { candidate });
      };
      const flushIce = async () => {
        const pc = pcRef.current; if (!pc?.remoteDescription) return;
        for (const c of pendingIceRef.current.splice(0)) {
          try { await pc.addIceCandidate(c); } catch (err) { log("queued ice rejected", err); }
        }
      };

      const createPc = () => {
        const pc = new RTCPeerConnection(PC_CONFIG(TURN_ENV));
        pcRef.current = pc;
        stream.getTracks().forEach((t) => {
          const sender = pc.addTrack(t, stream);
          try {
            const params = sender.getParameters();
            params.encodings = [{ ...(params.encodings?.[0] ?? {}),
              maxBitrate: t.kind === "video" ? 250_000 : AUDIO_MAX_BITRATE,
              maxFramerate: t.kind === "video" ? 15 : undefined,
              networkPriority: t.kind === "audio" ? "high" : "low",
              priority: t.kind === "audio" ? "high" : "low" } as RTCRtpEncodingParameters];
            (params as any).degradationPreference = "maintain-framerate";
            void sender.setParameters(params).catch(() => {});
          } catch { /* older browser */ }
        });
        // Prefer VP8 (best low-bitrate behaviour) when codec prefs supported.
        try {
          const caps = (RTCRtpReceiver as any).getCapabilities?.("video");
          const vp8 = caps?.codecs?.filter((c: any) => /vp8/i.test(c.mimeType)) ?? [];
          const rest = caps?.codecs?.filter((c: any) => !/vp8/i.test(c.mimeType)) ?? [];
          pc.getTransceivers().find((tr) => tr.sender.track?.kind === "video")
            ?.setCodecPreferences([...vp8, ...rest]);
        } catch { /* optional */ }
        pc.ontrack = (e) => {
          const el = remoteVideoRef.current; if (!el) return;
          if (e.streams[0]) el.srcObject = e.streams[0];
          else {
            const ms = (el.srcObject as MediaStream) ?? new MediaStream();
            ms.addTrack(e.track); el.srcObject = ms;
          }
          void el.play().catch(() => {});
        };
        pc.onicecandidate = (e) => {
          if (!e.candidate) return;
          const candidate = e.candidate.toJSON();
          if (!localIceRef.current.add(candidate)) return; // dedupe + cap
          diagRef.current.iceSent += 1; updateDiag();
          void sendSignal("ice", { candidate });
        };
        pc.onconnectionstatechange = () => {
          if (cancelled || pcRef.current !== pc) return;
          setConnState(pc.connectionState); updateDiag();
          log("connectionState", pc.connectionState, "ice", pc.iceConnectionState, "signaling", pc.signalingState);
          if (pc.connectionState === "connected") { setPhase("live"); setMessage("Connected — secure call in progress."); }
          if (pc.connectionState === "connecting") setPhase((p) => (p === "live" ? p : "connecting"));
          if (pc.connectionState === "failed") {
            setMessage("Connection failed on this network — reconnecting… If it does not recover, try mobile data or a different Wi-Fi and rejoin.");
            void recreatePc("ice failed");
          }
          if (pc.connectionState === "disconnected") setMessage("Connection interrupted — trying to reconnect…");
        };
        pc.oniceconnectionstatechange = () => { updateDiag(); };
        pc.onsignalingstatechange = () => { updateDiag(); };
        return pc;
      };

      const sendOffer = async (reason: string, force = false) => {
        const pc = pcRef.current;
        if (!pc || makingOfferRef.current || cancelled) return;
        if (pc.connectionState === "connected" || pc.connectionState === "closed") return;
        if (!peerPresentRef.current) return;
        // Anti-spam gate (screenshot Offer up54): backoff, hard cap, and stop
        // once ICE is checking or an answer arrived.
        if (!force && !shouldResendOffer({
          sends: offerResendsRef.current,
          msSinceLastSend: Date.now() - lastOfferAtRef.current,
          hasRemoteDescription: !!pc.remoteDescription,
          iceState: pc.iceConnectionState,
          connectionState: pc.connectionState,
          peerPresent: peerPresentRef.current,
        })) return;
        try {
          makingOfferRef.current = true;
          if (pc.signalingState === "stable") {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
          } else if (pc.signalingState !== "have-local-offer") {
            return; // mid-answer; the other side's offer is being handled
          }
          const plain = serializeDescription(pc.localDescription);
          if (!plain) { noteError("offer", "localDescription missing sdp"); return; }
          diagRef.current.offersSent += 1; offerResendsRef.current += 1; lastOfferAtRef.current = Date.now();
          log("offer send", diagRef.current.offersSent, reason);
          await sendSignal("offer", { sdp: plain });
          if (offerResendsRef.current <= 1) resendLocalIce(); // replay once, not every resend
          updateDiag();
          setPhase((p) => (p === "live" ? p : "connecting"));
          setMessage("Connected to the room — establishing secure call…");
        } catch (err) { noteError("offer", err); }
        finally { makingOfferRef.current = false; }
      };

      const recreatePc = async (reason: string) => {
        const now = Date.now();
        if (now - lastRecreateRef.current < 10000) return;
        lastRecreateRef.current = now;
        log("recreate PC", reason);
        try { pcRef.current?.close(); } catch { /* noop */ }
        localIceRef.current.clear(); pendingIceRef.current = [];
        offerSeenRef.current = false; offerResendsRef.current = 0; storedAnswerRef.current = null; answerResendsRef.current = 0; seenRemoteIceRef.current.clear();
        createPc(); updateDiag();
        if (peerPresentRef.current) {
          // Deterministic: polite side offers after recreate, other waits
          // for it (its 6s fallback covers a lost offer).
          if (polite) await sendOffer(`recreate:${reason}`, true);
          else void sendSignal("hello", { wantOffer: true });
        }
      };

      const markPeerPresent = (present: boolean) => {
        if (present && !peerPresentRef.current) {
          log("peer present"); peerSinceRef.current = Date.now();
        }
        if (!present) peerSinceRef.current = null;
        peerPresentRef.current = present;
        if (!cancelled) setPeerPresent(present);
        updateDiag();
        if (present && myRole === "doctor") void sendOffer("peer present");
      };

      createPc();

      // Handlers registered BEFORE subscribe; messages from the other user
      // id are accepted regardless of resolved role labels.
      const fromPeer = (payload: any) =>
        !!payload && payload.fromUserId !== user.id && (!peerUserId || !payload.fromUserId || payload.fromUserId === peerUserId);

      const ch = supabase.channel(consultChannelName(appointmentId), consultChannelConfig(user.id));
      channelRef.current = ch;

      ch.on("presence", { event: "sync" }, () => {
        markPeerPresent(peerPresentByUser(ch.presenceState(), user.id));
      })
        .on("broadcast", { event: "hello" }, ({ payload }: any) => {
          if (!fromPeer(payload)) return;
          markPeerPresent(true);
          const pc = pcRef.current;
          if (storedAnswerRef.current && pc && pc.connectionState !== "connected" && answerResendsRef.current < 5) {
            answerResendsRef.current += 1;
            void sendSignal("answer", { sdp: storedAnswerRef.current });
          } else if (myRole === "doctor" || payload.wantOffer) void sendOffer("hello");
        })
        .on("broadcast", { event: "offer" }, async ({ payload }: any) => {
          if (!fromPeer(payload)) return;
          markPeerPresent(true);
          if (!isValidDescription(payload.sdp)) { noteError("offer recv", "invalid sdp payload"); return; }
          diagRef.current.offersRecv += 1; offerSeenRef.current = true; updateDiag();
          const pc = pcRef.current; if (!pc) return;
          if (pc.remoteDescription && storedAnswerRef.current) {
            if (answerResendsRef.current < 5) { answerResendsRef.current += 1; await sendSignal("answer", { sdp: storedAnswerRef.current }); }
            return;
          }
          try {
            if (pc.signalingState === "have-local-offer") {
              if (!polite) { log("glare: impolite, ignoring peer offer"); return; }
              await pc.setLocalDescription({ type: "rollback" } as RTCSessionDescriptionInit);
            }
            if (pc.signalingState !== "stable" && pc.signalingState !== "have-remote-offer") return;
            await pc.setRemoteDescription(payload.sdp);
            await flushIce();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            const plain = serializeDescription(pc.localDescription);
            if (!plain) { noteError("answer", "localDescription missing sdp"); return; }
            diagRef.current.answersSent += 1; storedAnswerRef.current = plain;
            log("answer send");
            await sendSignal("answer", { sdp: plain });
            updateDiag();
            setPhase((p) => (p === "live" ? p : "connecting"));
            setMessage("Connected to the room — establishing secure call…");
          } catch (err) { noteError("answer", err); }
        })
        .on("broadcast", { event: "answer" }, async ({ payload }: any) => {
          if (!fromPeer(payload)) return;
          markPeerPresent(true);
          if (!isValidDescription(payload.sdp)) { noteError("answer recv", "invalid sdp payload"); return; }
          diagRef.current.answersRecv += 1; updateDiag();
          const pc = pcRef.current; if (!pc) return;
          if (pc.signalingState !== "have-local-offer") { log("answer ignored, signaling", pc.signalingState); return; }
          try {
            await pc.setRemoteDescription(payload.sdp);
            offerResendsRef.current = 0;
            await flushIce(); updateDiag();
            log("answer applied");
          } catch (err) { noteError("answer apply", err); }
        })
        .on("broadcast", { event: "ice" }, async ({ payload }: any) => {
          if (!fromPeer(payload) || !payload?.candidate) return;
          const iceKey = payload.candidate.candidate ?? "";
          if (!iceKey || seenRemoteIceRef.current.has(iceKey) || seenRemoteIceRef.current.size >= 48) return;
          seenRemoteIceRef.current.add(iceKey);
          diagRef.current.iceRecv += 1; updateDiag();
          const pc = pcRef.current; if (!pc) return;
          if (!pc.remoteDescription) { if (pendingIceRef.current.length < 24) pendingIceRef.current.push(payload.candidate); return; }
          try { await pc.addIceCandidate(payload.candidate); } catch (err) { log("ice rejected", err); }
        })
        .on("broadcast", { event: "bye" }, ({ payload }: any) => {
          if (!fromPeer(payload)) return;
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
            diagRef.current.lastError = `channel ${status}`; updateDiag();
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
      updateDiag();

      // Heartbeat + negotiation watchdog: doctor offers, patient falls back
      // to offering after 6s with no offer seen, stuck PC recreated at 18s.
      const heartbeat = window.setInterval(() => {
        if (cancelled || pcRef.current?.connectionState === "connected" || pcRef.current?.connectionState === "closed") return;
        void sendSignal("hello", {}); // presence tracked once on subscribe
      }, HELLO_INTERVAL_MS);
      const watchdog = window.setInterval(() => {
        const pc = pcRef.current;
        if (cancelled || !pc || pc.connectionState === "connected" || pc.connectionState === "closed") return;
        updateDiag();
        if (!peerPresentRef.current) return;
        const peerForMs = peerSinceRef.current ? Date.now() - peerSinceRef.current : 0;
        if (pc.connectionState === "new" && !pc.remoteDescription && peerForMs >= RECREATE_PC_MS) {
          void recreatePc("stuck new");
          peerSinceRef.current = Date.now();
          return;
        }
        if (myRole === "doctor") { void sendOffer("retry"); return; }
        if (shouldFallbackOffer({
          peerPresent: true,
          hasRemoteDescription: !!pc.remoteDescription,
          offerSeen: offerSeenRef.current,
          peerPresentForMs: peerForMs,
          connectionState: pc.connectionState,
        })) void sendOffer("patient fallback");
        else if (pc.signalingState === "have-local-offer" && !pc.remoteDescription) void sendOffer("fallback resend");
      }, OFFER_RETRY_MS);
      const adaptive = window.setInterval(async () => {
        const pc = pcRef.current;
        if (cancelled || !pc || pc.connectionState !== "connected") return;
        try {
          const stats = await pc.getStats();
          let loss = 0, rtt = 0;
          stats.forEach((r: any) => {
            if (r.type === "remote-inbound-rtp" && typeof r.fractionLost === "number") loss = Math.max(loss, r.fractionLost);
            if (r.type === "candidate-pair" && r.state === "succeeded" && r.currentRoundTripTime) rtt = r.currentRoundTripTime * 1000;
          });
          const target = chooseVideoBitrate(loss, rtt);
          const vSender = pc.getSenders().find((sd) => sd.track?.kind === "video");
          const vTrack = localStreamRef.current?.getVideoTracks()[0];
          if (target === 0) {
            if (vTrack?.enabled) { vTrack.enabled = false; setLowNet(true); setMessage("Low network — audio-only mode so the call does not drop. Tap camera to try video again."); }
          } else if (vSender) {
            const params = vSender.getParameters();
            if (params.encodings?.[0] && params.encodings[0].maxBitrate !== target) {
              params.encodings[0].maxBitrate = target;
              void vSender.setParameters(params).catch(() => {});
            }
            if (target < 250_000) setLowNet(true);
          }
        } catch { /* stats optional */ }
      }, 5000);
      timersRef.current.push(heartbeat, watchdog, adaptive);
    })();

    return () => { cancelled = true; cleanup(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId, user?.id, authLoading, joined]);

  const canJoin =
    role === "doctor"
      ? consent.telemedicine && consent.privacy
      : isConsentComplete(consent);

  const joinCall = () => {
    if (!canJoin || !user) return;
    // Record video-call consent; graceful local fallback, never blocks join.
    void recordConsent({
      userId: user.id,
      appointmentId: appointmentId ?? null,
      consentType: "video_call",
      guardianDeclaration: consent.guardian,
    });
    setPhase("checking");
    setMessage("Joining secure call…");
    setJoined(true);
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMuted(!track.enabled); }
  };
  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = !track.enabled; setCamOff(!track.enabled); if (track.enabled) setLowNet(false); }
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
        <a
          href="tel:112"
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
          aria-label="Emergency? Call 112"
        >
          <PhoneCall className="w-3.5 h-3.5" /> Emergency 112
        </a>
      </div>

      <div className="relative flex-1 mx-3 mb-3 rounded-3xl overflow-hidden bg-neutral-900">
        <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
        {phase !== "live" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-3">
            {(phase === "checking" || phase === "waiting" || phase === "connecting") && (
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            )}
            <p className="text-base font-medium">{message}</p>
            {phase === "lobby" && (
              <div className="w-full max-w-md space-y-3 overflow-y-auto max-h-[70dvh] pr-1">
                <p className="text-sm text-white/70">
                  {role === "doctor"
                    ? `You are joining as the doctor. ${peerName} will join this secure in-site call. It is not recorded by default.`
                    : `You are joining a secure in-site video consultation with ${peerName}. It is not recorded by default. Your camera and microphone turn on only after you tap Join.`}
                </p>
                <NotForEmergenciesNote dark />
                <ConsentGate
                  value={consent}
                  onChange={setConsent}
                  idPrefix="consult-consent"
                  showMarketing={false}
                  showGuardian={role !== "doctor"}
                  dark
                />
                <Button
                  variant="hero"
                  size="lg"
                  className="w-full rounded-full"
                  disabled={!canJoin}
                  onClick={joinCall}
                >
                  Join call
                </Button>
                {!canJoin && (
                  <p className="text-xs text-white/50">Tick the consent boxes above to join.</p>
                )}
              </div>
            )}
            {phase === "waiting" && !peerPresent && <p className="text-sm text-white/60">Keep this page open. {peerName} will appear here automatically.</p>}
            {(phase === "waiting" || phase === "connecting") && peerPresent && (
              <p className="text-sm text-emerald-300">{peerName} joined — connecting secure call…</p>
            )}
            {(phase === "waiting" || phase === "connecting") && (
              <button type="button" onClick={() => setShowDiag((v) => !v)} className="text-[11px] text-white/50 underline">
                {peerPresent ? "Both joined" : "Waiting"} · {connState === "connecting" ? "Connecting…" : connState} · Network details
              </button>
            )}
            {showDiag && diag && (
              <p className="text-[10px] leading-snug text-white/40 break-words max-w-full font-mono">{diag}</p>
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
        {lowNet && phase === "live" && (
          <div className="absolute top-4 right-4 bg-amber-500/90 text-black rounded-full px-3 py-1 text-xs font-medium">Low network · audio priority</div>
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
