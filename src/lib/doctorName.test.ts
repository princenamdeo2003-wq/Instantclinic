import { describe, expect, it } from "vitest";
import { drName } from "./doctorName";

describe("doctor display name", () => {
  it.each([
    ["Prince Namdeo", "Dr. Prince Namdeo"],
    ["Dr. Mahi Bishnoi", "Dr. Mahi Bishnoi"],
    ["Dr Sneha", "Dr. Sneha"],
    ["dr. Dr. Suyash Bhadoriya", "Dr. Suyash Bhadoriya"],
    ["Drishti Rao", "Dr. Drishti Rao"],
  ])("shows %s as %s", (saved, shown) => {
    expect(drName(saved)).toBe(shown);
  });
});
