import { describe, expect, it } from "vitest";
import {
  IceCandidateCache,
  consultChannelConfig,
  consultChannelName,
  isOfferer,
  isPolite,
  peerIsPresent,
  rolesPresent,
  shouldIceRestart,
  shouldSendOffer,
} from "./consultSignaling";

const APPT = "123e4567-e89b-12d3-a456-426614174000";

describe("consult signaling channel", () => {
  it("uses one deterministic public config on both sides (no private/public split)", () => {
    const doctor = consultChannelConfig("doctor-user");
    const patient = consultChannelConfig("patient-user");
    expect(doctor.config.private).toBe(false);
    expect(patient.config.private).toBe(false);
    expect(doctor.config.broadcast).toEqual({ self: false, ack: true });
    expect(patient.config.broadcast).toEqual(doctor.config.broadcast);
    expect(consultChannelName(APPT)).toBe(`consult-${APPT}`);
  });

  it("doctor offers (impolite), patient answers (polite)", () => {
    expect(isOfferer("doctor")).toBe(true);
    expect(isOfferer("patient")).toBe(false);
    expect(isPolite("patient")).toBe(true);
    expect(isPolite("doctor")).toBe(false);
  });
});

describe("offer retry decision", () => {
  const base = { peerPresent: true, hasRemoteDescription: false, connectionState: "new" };
  it("doctor sends/resends offer until an answer is applied", () => {
    expect(shouldSendOffer({ role: "doctor", ...base })).toBe(true);
    expect(shouldSendOffer({ role: "doctor", ...base, hasRemoteDescription: true })).toBe(false);
    expect(shouldSendOffer({ role: "doctor", ...base, peerPresent: false })).toBe(false);
    expect(shouldSendOffer({ role: "doctor", ...base, connectionState: "connected" })).toBe(false);
  });
  it("patient never offers", () => {
    expect(shouldSendOffer({ role: "patient", ...base })).toBe(false);
  });
  it("escalates to ICE restart after repeated unanswered resends", () => {
    expect(shouldIceRestart(0)).toBe(false);
    expect(shouldIceRestart(4)).toBe(true);
  });
});

describe("presence", () => {
  it("detects the peer role from presence state", () => {
    const state = { u1: [{ role: "doctor" }], u2: [{ role: "patient" }] };
    expect(rolesPresent(state).sort()).toEqual(["doctor", "patient"]);
    expect(peerIsPresent(state, "doctor")).toBe(true);
    expect(peerIsPresent(state, "patient")).toBe(true);
    expect(peerIsPresent({ u1: [{ role: "doctor" }] }, "doctor")).toBe(false);
    expect(peerIsPresent({}, "patient")).toBe(false);
  });
});

describe("ICE candidate cache", () => {
  it("dedupes and replays candidates gathered before the peer joined", () => {
    const cache = new IceCandidateCache();
    const c1 = { candidate: "candidate:1 udp host", sdpMid: "0" };
    expect(cache.add(c1)).toBe(true);
    expect(cache.add(c1)).toBe(false);
    expect(cache.add({ candidate: "candidate:2 udp srflx", sdpMid: "0" })).toBe(true);
    expect(cache.list()).toHaveLength(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});

// Simulated two-peer signaling bus: verifies the hello -> offer (with resend
// when the first offer is dropped) -> answer -> ICE replay sequence connects
// even when early messages are lost, which is exactly the reported failure.
describe("simulated signaling exchange", () => {
  it("connects despite a dropped first offer and early ICE loss", () => {
    type Msg = { event: string; payload: any };
    const inbox: Record<string, Msg[]> = { doctor: [], patient: [] };
    let dropNextOffer = true;
    const send = (to: string, msg: Msg) => {
      if (msg.event === "offer" && dropNextOffer) { dropNextOffer = false; return; }
      inbox[to].push(msg);
    };

    const doctorIce = new IceCandidateCache();
    doctorIce.add({ candidate: "candidate:d1", sdpMid: "0" }); // gathered pre-join, "lost"

    let doctorHasAnswer = false;
    let patientAnswered = false;
    let resends = 0;

    const doctorTick = () => {
      if (!shouldSendOffer({ role: "doctor", peerPresent: true, hasRemoteDescription: doctorHasAnswer, connectionState: "new" })) return;
      resends += 1;
      send("patient", { event: "offer", payload: { sdp: "offer-sdp" } });
      for (const c of doctorIce.list()) send("patient", { event: "ice", payload: { candidate: c } });
    };
    const patientTick = () => {
      for (const msg of inbox.patient.splice(0)) {
        if (msg.event === "offer" && !patientAnswered) {
          patientAnswered = true;
          send("doctor", { event: "answer", payload: { sdp: "answer-sdp" } });
        }
      }
    };
    const doctorInbox = () => {
      for (const msg of inbox.doctor.splice(0)) {
        if (msg.event === "answer") doctorHasAnswer = true;
      }
    };

    for (let round = 0; round < 6 && !doctorHasAnswer; round++) {
      doctorTick(); patientTick(); doctorInbox();
    }
    expect(resends).toBeGreaterThan(1); // first offer dropped, resend recovered
    expect(patientAnswered).toBe(true);
    expect(doctorHasAnswer).toBe(true);
  });
});

import {
  isPolitePeer,
  isValidDescription,
  peerPresentByUser,
  serializeDescription,
  shouldFallbackOffer,
} from "./consultSignaling";

describe("plain SDP serialization (both joined, Connection: new)", () => {
  it("sends plain {type,sdp} strings, not a live RTCSessionDescription", () => {
    const live = { type: "offer", sdp: "v=0\r\n..." } as RTCSessionDescription;
    const plain = serializeDescription(live);
    expect(plain).toEqual({ type: "offer", sdp: "v=0\r\n..." });
    expect(JSON.parse(JSON.stringify({ sdp: plain })).sdp.sdp).toContain("v=0");
    expect(serializeDescription(null)).toBeNull();
    expect(isValidDescription(plain)).toBe(true);
    expect(isValidDescription({})).toBe(false);
    expect(isValidDescription({ type: "offer", sdp: "" })).toBe(false);
  });
  it("polite side is deterministic by user id", () => {
    expect(isPolitePeer("aaa", "bbb")).toBe(true);
    expect(isPolitePeer("bbb", "aaa")).toBe(false);
  });
  it("peer presence is by user id, not role label", () => {
    expect(peerPresentByUser({ me: [{}], other: [{}] }, "me")).toBe(true);
    expect(peerPresentByUser({ me: [{}] }, "me")).toBe(false);
  });
  it("patient fallback-offers after 15s with no offer seen (6s caused glare)", () => {
    const base = { peerPresent: true, hasRemoteDescription: false, offerSeen: false, connectionState: "new" };
    expect(shouldFallbackOffer({ ...base, peerPresentForMs: 3000 })).toBe(false);
    expect(shouldFallbackOffer({ ...base, peerPresentForMs: 15000 })).toBe(true);
    expect(shouldFallbackOffer({ ...base, peerPresentForMs: 6000 })).toBe(false);
    expect(shouldFallbackOffer({ ...base, peerPresentForMs: 16000, offerSeen: true })).toBe(false);
    expect(shouldFallbackOffer({ ...base, peerPresentForMs: 16000, hasRemoteDescription: true })).toBe(false);
  });
});

import { buildIceServers, chooseVideoBitrate, shouldResendOffer, MAX_OFFER_SENDS } from "./consultSignaling";

describe("rural low-network", () => {
  it("multiple STUN by default, TURN only from env", () => {
    expect(buildIceServers()).toHaveLength(1);
    expect((buildIceServers()[0].urls as string[]).length).toBeGreaterThanOrEqual(3);
    const withTurn = buildIceServers({ urls: "turn:relay.example:3478, turns:relay.example:5349", username: "u", credential: "c" });
    expect(withTurn).toHaveLength(2);
    expect(withTurn[1].username).toBe("u");
  });
  it("offer resend stops on ICE checking / answer / cap, with backoff", () => {
    const base = { sends: 1, msSinceLastSend: 99999, hasRemoteDescription: false, iceState: "new", connectionState: "new", peerPresent: true };
    expect(shouldResendOffer(base)).toBe(true);
    expect(shouldResendOffer({ ...base, iceState: "checking" })).toBe(false);
    expect(shouldResendOffer({ ...base, hasRemoteDescription: true })).toBe(false);
    expect(shouldResendOffer({ ...base, sends: MAX_OFFER_SENDS })).toBe(false);
    expect(shouldResendOffer({ ...base, sends: 3, msSinceLastSend: 1000 })).toBe(false);
    expect(shouldResendOffer({ ...base, sends: 0, msSinceLastSend: 0 })).toBe(true);
  });
  it("bitrate ladder drops to audio-only on bad network", () => {
    expect(chooseVideoBitrate(0, 100)).toBe(250_000);
    expect(chooseVideoBitrate(0.08, 100)).toBe(150_000);
    expect(chooseVideoBitrate(0.2, 100)).toBe(80_000);
    expect(chooseVideoBitrate(0.4, 100)).toBe(0);
    expect(chooseVideoBitrate(0, 2000)).toBe(0);
  });
});
