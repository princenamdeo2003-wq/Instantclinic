// Deterministic signaling config + retry helpers for the in-site video call.
//
// ROOT CAUSE of "both sides waiting forever" (2026-12-25): the room tried a
// PRIVATE Supabase Realtime channel first. This project has a permissive
// SELECT policy on realtime.messages (so private join/subscribe succeeds) but
// NO INSERT policy granting broadcast/presence sends on `consult-*` topics.
// Every hello/offer/ICE/presence-track was therefore silently dropped by
// Realtime authorization, presence never showed the peer, and both sides sat
// on "waiting". The public fallback only ran on CHANNEL_ERROR/TIMED_OUT,
// which never happened because subscribe itself succeeded.
//
// Fix: ONE deterministic channel config for both participants — public
// broadcast, ack on, presence keyed by user id. The participant gate stays in
// ConsultRoom (confirmed appointment + patient/doctor row check before
// subscribing) and the topic is the unguessable appointment UUID. A scoped
// realtime.messages policy migration is included so the room can move back to
// private once that migration is actually applied and verified; until then
// code must not guess per-side (private on one side, public on the other
// never meet).

export type ConsultRole = "doctor" | "patient";

export const consultChannelName = (appointmentId: string) => `consult-${appointmentId}`;

export const consultChannelConfig = (userId: string) => ({
  config: {
    // Deterministic on BOTH sides. Do not make this conditional.
    private: false,
    broadcast: { self: false, ack: true },
    presence: { key: userId },
  },
});

// Perfect-negotiation roles: doctor is the impolite offerer, patient polite.
// Only the doctor ever creates offers, so glare cannot happen; the patient
// rolls back / re-answers if a renegotiation offer arrives mid-answer.
export const isPolite = (role: ConsultRole) => role === "patient";
export const isOfferer = (role: ConsultRole) => role === "doctor";

export const HELLO_INTERVAL_MS = 10000;
export const OFFER_RETRY_MS = 4000;
export const MAX_OFFER_RESENDS_BEFORE_ICE_RESTART = 4;
export const MAX_OFFER_SENDS = 6; // hard cap: screenshot showed Offer up54 spam

/** Doctor should (re)send the offer while no answer has been applied. */
export function shouldSendOffer(opts: {
  role: ConsultRole;
  peerPresent: boolean;
  hasRemoteDescription: boolean;
  connectionState: string;
}): boolean {
  if (!isOfferer(opts.role)) return false;
  if (!opts.peerPresent) return false;
  if (opts.hasRemoteDescription) return false;
  if (opts.connectionState === "connected" || opts.connectionState === "closed") return false;
  return true;
}

/** After several unanswered resends, escalate to a fresh ICE-restart offer. */
export const shouldIceRestart = (resends: number) =>
  resends >= MAX_OFFER_RESENDS_BEFORE_ICE_RESTART;

/**
 * Cache of locally gathered ICE candidates. Candidates gathered before the
 * peer subscribes are lost on the wire, so they are resent on every hello /
 * offer resend. Deduped by candidate string.
 */
export class IceCandidateCache {
  private seen = new Set<string>();
  private items: RTCIceCandidateInit[] = [];

  add(candidate: RTCIceCandidateInit): boolean {
    const key = candidate.candidate ?? "";
    if (!key || this.seen.has(key) || this.items.length >= 24) return false;
    this.seen.add(key);
    this.items.push(candidate);
    return true;
  }

  list(): RTCIceCandidateInit[] {
    return [...this.items];
  }

  clear() {
    this.seen.clear();
    this.items = [];
  }

  get size() {
    return this.items.length;
  }
}

/** Presence state -> roles present (deduped). */
export function rolesPresent(state: Record<string, Array<{ role?: string }>>): ConsultRole[] {
  const roles = new Set<ConsultRole>();
  for (const entries of Object.values(state)) {
    for (const entry of entries ?? []) {
      if (entry?.role === "doctor" || entry?.role === "patient") roles.add(entry.role);
    }
  }
  return [...roles];
}

export const peerIsPresent = (state: Record<string, Array<{ role?: string }>>, myRole: ConsultRole) =>
  rolesPresent(state).includes(myRole === "doctor" ? "patient" : "doctor");

// --- 2026-12-25 second stuck report: both joined, Connection: new ---
// Presence/hello now work, but offer/answer never progressed. Suspects:
// (1) RTCSessionDescription sent as a live object in the broadcast payload —
//     its type/sdp are prototype getters; if any layer serializes own
//     enumerable props only, the peer receives {} and setRemoteDescription
//     throws (previously only console-logged). Always send plain strings.
// (2) Role-gated handlers: offer accepted only by "patient" from "doctor".
//     If both devices resolve the same role (shared/test account), every
//     offer is silently ignored. Accept signals from the other USER id,
//     whatever role each side resolved.
// (3) Doctor-only offerer: if the doctor side never offers (or its offers
//     are ignored), nobody offers. Patient falls back to offering after 6s.

export interface PlainDescription { type: RTCSdpType; sdp: string }

export function serializeDescription(desc: RTCSessionDescription | null): PlainDescription | null {
  if (!desc || !desc.sdp) return null;
  return { type: desc.type, sdp: desc.sdp };
}

export function isValidDescription(v: unknown): v is PlainDescription {
  const d = v as PlainDescription | null;
  return !!d && (d.type === "offer" || d.type === "answer") && typeof d.sdp === "string" && d.sdp.length > 0;
}

/** Deterministic polite side by user-id comparison (perfect negotiation). */
export const isPolitePeer = (myUserId: string, peerUserId: string) => myUserId < peerUserId;

export const FALLBACK_OFFER_MS = 15000; // only if doctor offer truly never arrives; 6s caused glare
export const RECREATE_PC_MS = 18000;

/** Non-primary side offers if peer present but no offer/remote desc seen. */
export function shouldFallbackOffer(opts: {
  peerPresent: boolean;
  hasRemoteDescription: boolean;
  offerSeen: boolean;
  peerPresentForMs: number;
  connectionState: string;
}): boolean {
  if (!opts.peerPresent || opts.hasRemoteDescription || opts.offerSeen) return false;
  if (opts.connectionState === "connected" || opts.connectionState === "closed") return false;
  return opts.peerPresentForMs >= FALLBACK_OFFER_MS;
}

/** Peer = any presence key that is not me (role labels may collide). */
export const peerPresentByUser = (state: Record<string, unknown[]>, myUserId: string) =>
  Object.keys(state).some((k) => k && k !== myUserId);

// --- Rural low-network optimization (2026-12-25) ---
// Screenshot: Offer up54, ICE up45/down100, Answer down0, ICE checking stuck.
// Causes: hello every 3s re-triggered offers, watchdog resent offer+full ICE
// replay every 3s forever, patient fallback offer at 6s created glare while
// doctor offer was in flight. Fixes below: hard caps, backoff, stop once
// ICE is checking/connected or an answer/remote description exists, batched
// deduped ICE, low-bitrate media, env-configurable TURN.

export interface TurnEnv { urls?: string; username?: string; credential?: string }

/** Multiple public STUN + optional TURN from env (VITE_TURN_*). No hardcoded
 *  third-party TURN credentials: anonymous free TURN relays are unreliable /
 *  abuse-prone. Free tiers needing an account: Metered (openrelay) ~20GB/mo,
 *  Cloudflare Realtime TURN (free allowance, needs CF account + API token to
 *  mint credentials server-side). Set VITE_TURN_URLS (comma separated),
 *  VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL in Lovable env to enable. */
export function buildIceServers(turn?: TurnEnv): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
  ];
  const urls = (turn?.urls ?? "").split(",").map((u) => u.trim()).filter(Boolean);
  if (urls.length) servers.push({ urls, username: turn?.username, credential: turn?.credential });
  return servers;
}

export const PC_CONFIG = (turn?: TurnEnv): RTCConfiguration => ({
  iceServers: buildIceServers(turn),
  bundlePolicy: "max-bundle",
  rtcpMuxPolicy: "require",
  iceCandidatePoolSize: 4,
  iceTransportPolicy: "all",
});

/** Start small for rural networks; sender cap keeps uplink usable on 3G/weak 4G. */
export const LOW_BW_MEDIA: MediaStreamConstraints = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  video: {
    width: { ideal: 320, max: 640 },
    height: { ideal: 240, max: 480 },
    frameRate: { ideal: 15, max: 20 },
    facingMode: "user",
  },
};

export const VIDEO_BITRATE_LADDER = [250_000, 150_000, 80_000, 0] as const; // 0 = audio-only
export const AUDIO_MAX_BITRATE = 32_000;

/** Pick sender bitrate from loss/RTT; 0 means drop video, keep audio (priority). */
export function chooseVideoBitrate(lossRatio: number, rttMs: number): number {
  if (lossRatio > 0.25 || rttMs > 1200) return 0;
  if (lossRatio > 0.12 || rttMs > 700) return 80_000;
  if (lossRatio > 0.05 || rttMs > 400) return 150_000;
  return 250_000;
}

/** Offer resend gate: stop on answer, ICE checking/connected, or cap. */
export function shouldResendOffer(opts: {
  sends: number; msSinceLastSend: number; hasRemoteDescription: boolean;
  iceState: string; connectionState: string; peerPresent: boolean;
}): boolean {
  if (!opts.peerPresent || opts.hasRemoteDescription) return false;
  if (["checking", "connected", "completed"].includes(opts.iceState)) return false;
  if (["connected", "closed", "connecting"].includes(opts.connectionState)) return false;
  if (opts.sends >= MAX_OFFER_SENDS) return false;
  const backoff = Math.min(2000 * 2 ** Math.max(0, opts.sends - 1), 15000);
  return opts.sends === 0 || opts.msSinceLastSend >= backoff;
}
