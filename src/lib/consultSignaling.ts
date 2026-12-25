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
