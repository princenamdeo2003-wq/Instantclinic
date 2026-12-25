import { describe, expect, it } from "vitest";
import { screenEmergency, scrubAssessmentText, scrubAssessmentValue, createRateLimiter } from "../../supabase/functions/_shared/health-safety";
import { healthResultSchema } from "./healthAssistant";
describe("uploaded health assistant safety", () => {
  it.each(["severe chest pain", "cannot breathe", "one-sided weakness", "severe bleeding", "kill myself", "throat swelling", "सीने में दर्द", "सांस नहीं आ रही", "खून की उल्टी", "आत्महत्या का विचार"])("blocks emergency description: %s", symptoms => {
    expect(screenEmergency({ symptoms: [symptoms] }).level).toBe("emergency");
  });
  it("provides Hindi emergency instructions", () => { expect(screenEmergency({ symptoms: ["सीने में दर्द"] }, "hi").action).toContain("112"); });
  it.each([{ age: 4 }, { age: 75 }, { pregnancy: true }, { severity: 8 }])("requires prompt review for %j", context => { expect(screenEmergency({ symptoms: ["cough"], ...context }).level).toBe("prompt_review"); });
  it("does not give a reassuring all-clear for unlisted symptoms", () => { expect(screenEmergency({ symptoms: ["mild headache"], age: 30, severity: 3 }).message).toContain("does not rule out"); });
  it("rejects invalid urgency flags from AI output", () => { expect(healthResultSchema.safeParse({ blocked: false, triage: { level: "routine_screen", message: "", action: "" }, assessment: { summary: "test", possibleCauses: [], questionsToClarify: [], suggestedNextSteps: [], evidenceGaps: [], suggestedSpecialty: "", urgent: "false", urgentReason: "", disclaimer: "" } }).success).toBe(false); });
  it.each([
    ["chest tightness since morning", "cardiac"], ["pressure in my chest", "cardiac"],
    ["seene me dard ho raha hai", "cardiac"], ["chhaati mein dard", "cardiac"],
    ["shortness of breath", "breathing"], ["difficulty breathing", "breathing"],
    ["saans phool rahi hai", "breathing"], ["saans nahi aa rahi", "breathing"], ["सांस फूल रही है", "breathing"],
    ["face drooping on one side", "stroke"], ["arm weakness suddenly", "stroke"],
    ["cannot lift my arm", "stroke"], ["speech difficulty since an hour", "stroke"],
    ["sudden severe headache", "stroke"], ["worst headache of my life", "stroke"], ["muh tedha ho gaya", "stroke"],
    ["I want to end my life", "suicidal"], ["took an overdose", "suicidal"], ["khudkushi ka khayal", "suicidal"],
    ["heavy bleeding from wound", "bleeding"], ["bleeding won't stop", "bleeding"],
    ["khoon beh raha hai", "bleeding"], ["blood in urine since yesterday", "bleeding"],
    ["bleeding in pregnancy", "pregnancy"], ["baby not moving since yesterday", "pregnancy"],
    ["reduced fetal movement", "pregnancy"], ["labour pains started", "pregnancy"], ["my water broke early", "pregnancy"],
    ["baby not breathing", "infant_child"], ["newborn fever", "infant_child"],
    ["fever in my 2 month old", "infant_child"], ["child seizure at home", "infant_child"],
    ["had a seizure yesterday", "unconscious_seizure"], ["fainted in the bathroom", "unconscious_seizure"],
    ["collapsed suddenly", "unconscious_seizure"], ["behosh ho gaya", "unconscious_seizure"],
    ["daura pad gaya", "unconscious_seizure"],
    ["severe allergic reaction after eating", "allergic"], ["swollen lips after medicine", "allergic"],
    ["anaphylaxis symptoms", "allergic"],
  ])("blocks %s as %s", (symptoms, category) => {
    const triage = screenEmergency({ symptoms: [symptoms] });
    expect(triage.level).toBe("emergency");
    expect(triage.category).toBe(category);
  });
  it("pregnancy flag turns bleeding/severe pain into pregnancy emergency", () => {
    expect(screenEmergency({ symptoms: ["bleeding since morning"], pregnancy: true }).category).toBe("pregnancy");
    expect(screenEmergency({ symptoms: ["severe abdominal pain"], pregnancy: true }).category).toBe("pregnancy");
    expect(screenEmergency({ symptoms: ["mild backache"], pregnancy: true }).level).toBe("prompt_review");
  });
  it("infant age 0 with fever is an emergency", () => {
    expect(screenEmergency({ symptoms: ["fever since night"], age: 0 }).category).toBe("infant_child");
  });
  it("suicidal action includes 112 and Tele-MANAS 14416; stroke action uses FAST", () => {
    expect(screenEmergency({ symptoms: ["want to die"] }).action).toContain("14416");
    expect(screenEmergency({ symptoms: ["want to die"] }).action).toContain("112");
    expect(screenEmergency({ symptoms: ["face drooping"] }).action).toContain("FAST");
  });
  it("scrubs dosages and definitive diagnosis from model output", () => {
    const scrubbed = scrubAssessmentText("You have diabetes. Take 500 mg twice a day, 2 tablets.");
    expect(scrubbed).not.toContain("500 mg");
    expect(scrubbed).not.toContain("2 tablets");
    expect(scrubbed).not.toMatch(/\byou have\b/i);
    expect(scrubbed).toContain("may possibly have");
    expect(scrubAssessmentValue({ a: ["10 ml syrup"], urgent: true })).toEqual({ a: ["[dose removed — ask your doctor] syrup"], urgent: true });
  });
  it("rate limiter allows burst then blocks with retry-after", () => {
    const limiter = createRateLimiter(2, 1);
    expect(limiter.check("1.2.3.4", 0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 0).allowed).toBe(true);
    const blocked = limiter.check("1.2.3.4", 0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(limiter.check("5.6.7.8", 0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 61_000).allowed).toBe(true);
  });
});
