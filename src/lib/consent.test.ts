import { describe, expect, it } from "vitest";
import {
  CONSENT_VERSION,
  EMPTY_CONSENT,
  GUARDIAN_DECLARATION_EN,
  MARKETING_CONSENT_EN,
  PRIVACY_CONSENT_EN,
  TELEMEDICINE_CONSENT_EN,
  TELEMEDICINE_CONSENT_HI,
  consentPayload,
  hasEmergencyRedFlag,
  isConsentComplete,
} from "./consent";

describe("consent version + wording", () => {
  it("has a dated version constant", () => {
    expect(CONSENT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}-v\d+$/);
  });

  it("telemedicine consent covers identity, limits, recording, prescriptions, emergencies (EN + HI)", () => {
    const en = TELEMEDICINE_CONSENT_EN.join(" ");
    expect(en).toMatch(/teleconsultation/i);
    expect(en).toMatch(/cannot physically examine/i);
    expect(en).toMatch(/not recorded by default/i);
    expect(en).toMatch(/prescription/i);
    expect(en).toMatch(/NOT for emergencies/i);
    expect(en).toContain("112");
    expect(TELEMEDICINE_CONSENT_HI).toHaveLength(TELEMEDICINE_CONSENT_EN.length);
    expect(TELEMEDICINE_CONSENT_HI.join(" ")).toContain("112");
  });

  it("privacy, guardian and marketing are separate texts", () => {
    expect(PRIVACY_CONSENT_EN).toMatch(/withdraw/i);
    expect(GUARDIAN_DECLARATION_EN).toMatch(/18 years or older/);
    expect(GUARDIAN_DECLARATION_EN).toMatch(/guardian/i);
    expect(MARKETING_CONSENT_EN).toMatch(/optional/i);
    expect(MARKETING_CONSENT_EN).toMatch(/not required for booking/i);
  });

  it("marketing starts unchecked and is not required to complete consent", () => {
    expect(EMPTY_CONSENT.marketing).toBe(false);
    expect(isConsentComplete(EMPTY_CONSENT)).toBe(false);
    expect(
      isConsentComplete({ telemedicine: true, privacy: true, guardian: true, marketing: false }),
    ).toBe(true);
    expect(
      isConsentComplete({ telemedicine: true, privacy: true, guardian: false, marketing: true }),
    ).toBe(false);
  });

  it("payload carries the version for server enforcement", () => {
    const p = consentPayload({ telemedicine: true, privacy: true, guardian: true, marketing: false });
    expect(p.version).toBe(CONSENT_VERSION);
    expect(p.guardianDeclaration).toBe(true);
    expect(p.marketingOptIn).toBe(false);
  });
});

describe("emergency red-flag reason check", () => {
  it.each([
    "severe chest pain since morning",
    "chest tightness",
    "seene mein dard hai",
    "सीने में दर्द",
    "cannot breathe properly",
    "saans nahi aa rahi",
    "सांस नहीं आ रही",
    "face droop and slurred speech",
    "patient fainted twice",
    "behosh ho gaya",
    "seizure last night",
    "heavy bleeding",
    "khoon beh raha hai",
    "feeling suicidal",
    "throat swelling after medicine",
    "bleeding in pregnancy",
  ])("flags: %s", (reason) => {
    expect(hasEmergencyRedFlag(reason)).toBe(true);
  });

  it.each([
    "fever and cough",
    "follow-up for diabetes",
    "skin rash on arm",
    "headache since yesterday",
    "general check-up",
    "",
  ])("does not flag routine reason: %s", (reason) => {
    expect(hasEmergencyRedFlag(reason)).toBe(false);
  });

  it("handles null/undefined", () => {
    expect(hasEmergencyRedFlag(null)).toBe(false);
    expect(hasEmergencyRedFlag(undefined)).toBe(false);
  });
});
