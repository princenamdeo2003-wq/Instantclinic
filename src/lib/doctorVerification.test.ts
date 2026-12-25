import { describe, expect, it } from "vitest";
import { hasValidRegistrationNo, isVerifiedDoctor, scrubBioContacts } from "./doctorVerification";

describe("hasValidRegistrationNo", () => {
  it("rejects placeholders used by lab listings", () => {
    for (const reg of ["na", "NA", "N/A", "", "  ", null, undefined, "nil", "-"]) {
      expect(hasValidRegistrationNo(reg)).toBe(false);
    }
  });
  it("accepts real council numbers", () => {
    for (const reg of ["MP-15139", "DMC/R/8990", "88637", "I-81303-A"]) {
      expect(hasValidRegistrationNo(reg)).toBe(true);
    }
  });
});

describe("isVerifiedDoctor", () => {
  it("verified status earns the badge", () => {
    expect(isVerifiedDoctor({ verification_status: "verified", registration_no: "na" })).toBe(true);
  });
  it("legacy mci_verified needs a real registration number", () => {
    expect(isVerifiedDoctor({ mci_verified: true, registration_no: "MP-15139" })).toBe(true);
    expect(isVerifiedDoctor({ mci_verified: true, registration_no: "na" })).toBe(false);
    expect(isVerifiedDoctor({ mci_verified: true, registration_no: null })).toBe(false);
  });
  it("registration number alone never earns the badge (labs)", () => {
    expect(isVerifiedDoctor({ mci_verified: false, registration_no: "MP-15139" })).toBe(false);
    expect(isVerifiedDoctor({ registration_no: "na" })).toBe(false);
    expect(isVerifiedDoctor(null)).toBe(false);
  });
});

describe("scrubBioContacts", () => {
  it("removes phone, WhatsApp and email but keeps the bio", () => {
    const bio = "MBBS from GMC Bhopal. Call on +91 98765 43210 or WhatsApp 9876543210. Email dr@example.com for reports.";
    const out = scrubBioContacts(bio);
    expect(out).toContain("MBBS from GMC Bhopal");
    expect(out).not.toMatch(/98765|example\.com|\+91/);
  });
  it("keeps years and short numbers", () => {
    expect(scrubBioContacts("Practising since 2014, 10 years experience.")).toContain("2014");
  });
  it("handles empty bios", () => {
    expect(scrubBioContacts(null)).toBe("");
    expect(scrubBioContacts(undefined)).toBe("");
  });
});
