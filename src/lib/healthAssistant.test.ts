import { describe, expect, it } from "vitest";
import { screenEmergency } from "../../supabase/functions/_shared/health-safety";
import { healthResultSchema } from "./healthAssistant";
describe("uploaded health assistant safety", () => {
  it.each(["severe chest pain", "cannot breathe", "one-sided weakness", "severe bleeding", "kill myself", "throat swelling", "सीने में दर्द", "सांस नहीं आ रही", "खून की उल्टी", "आत्महत्या का विचार"])("blocks emergency description: %s", symptoms => {
    expect(screenEmergency({ symptoms: [symptoms] }).level).toBe("emergency");
  });
  it("provides Hindi emergency instructions", () => { expect(screenEmergency({ symptoms: ["सीने में दर्द"] }, "hi").action).toContain("112"); });
  it.each([{ age: 4 }, { age: 75 }, { pregnancy: true }, { severity: 8 }])("requires prompt review for %j", context => { expect(screenEmergency({ symptoms: ["cough"], ...context }).level).toBe("prompt_review"); });
  it("does not give a reassuring all-clear for unlisted symptoms", () => { expect(screenEmergency({ symptoms: ["mild headache"], age: 30, severity: 3 }).message).toContain("does not rule out"); });
  it("rejects invalid urgency flags from AI output", () => { expect(healthResultSchema.safeParse({ blocked: false, triage: { level: "routine_screen", message: "", action: "" }, assessment: { summary: "test", possibleCauses: [], questionsToClarify: [], suggestedNextSteps: [], evidenceGaps: [], suggestedSpecialty: "", urgent: "false", urgentReason: "", disclaimer: "" } }).success).toBe(false); });
});
