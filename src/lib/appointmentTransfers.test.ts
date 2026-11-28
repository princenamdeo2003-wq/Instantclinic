import { describe, expect, it } from "vitest";
import { isAppointmentTransferEligible, isFutureAppointmentTime } from "./appointmentTransfers";

const now = new Date("2026-11-28T07:16:00.000Z");

describe("appointment transfer eligibility", () => {
  it("allows a pending appointment after its scheduled time", () => {
    expect(isAppointmentTransferEligible("pending", "2026-11-28T07:15:00.000Z", now)).toBe(true);
  });

  it("does not allow a pending appointment before its scheduled time", () => {
    expect(isAppointmentTransferEligible("pending", "2026-11-28T07:17:00.000Z", now)).toBe(false);
  });

  it.each(["confirmed", "completed", "cancelled"])(
    "does not allow a %s appointment even after its scheduled time",
    (status) => {
      expect(isAppointmentTransferEligible(status, "2026-11-28T07:15:00.000Z", now)).toBe(false);
    },
  );

  it("requires the replacement appointment time to be in the future", () => {
    expect(isFutureAppointmentTime("2026-11-28T07:17:00.000Z", now)).toBe(true);
    expect(isFutureAppointmentTime("2026-11-28T07:16:00.000Z", now)).toBe(false);
    expect(isFutureAppointmentTime("2026-11-28T07:15:00.000Z", now)).toBe(false);
  });
});
