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

export const HELLO_INTERVAL_MS = 3000;
export const OFFER_RETRY_MS = 3000;
export const MAX_OFFER_RESENDS_BEFORE_ICE_RESTART = 4;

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
    if (!key || this.seen.has(key)) return false;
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

export const FALLBACK_OFFER_MS = 6000;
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
