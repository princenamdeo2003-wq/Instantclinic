import { describe, expect, it } from "vitest";
import { buildLlmsTxt, GEO_FAQS, ENTITY_FACTS } from "./geoContent";

describe("GEO / llms.txt", () => {
  it("contains entity facts and honest answers, no invented ratings", () => {
    const txt = buildLlmsTxt(
      [{ id: "abc", full_name: "Prince Namdeo", specialty: "Endocrinology", consultation_fee: 500 }],
      [{ hospital: { id: "h1", name: "Rahat Hospital", city: "Bhubaneswar", kind: "hospital" } }],
      [{ id: "l1", name: "DDC Laboratories India", city: "Delhi" }],
    );
    expect(txt).toContain("# InstantClinic");
    expect(txt).toContain(ENTITY_FACTS.udyam);
    expect(txt).toContain("Dr Prince Namdeo");
    expect(txt).toContain("/d/abc/dr-prince-namdeo");
    expect(txt).toContain("Rahat Hospital");
    expect(txt).toContain("DDC Laboratories India");
    expect(txt).toContain("not affiliated with Practo");
    expect(txt).toContain("112");
    expect(txt.toLowerCase()).not.toMatch(/4\.\d\s*(star|rating)|\d+\s*lakh patients|rated #1/);
  });

  it("answers the target questions directly", () => {
    const qs = GEO_FAQS.map((f) => f.q.toLowerCase()).join(" ");
    expect(qs).toContain("best online doctor consultation");
    expect(qs).toContain("practo alternative");
    expect(qs).toContain("endocrinologist in bhopal");
  });
});
