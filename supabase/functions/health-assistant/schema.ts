import { z } from "npm:zod@3.25.76";
export const IntakeSchema = z.object({
  consent: z.literal(true), language: z.enum(["en", "hi"]),
  symptoms: z.string().trim().min(10).max(3000),
  age: z.number().int().min(0).max(120).optional(),
  severity: z.number().int().min(1).max(10).optional(),
  pregnancy: z.boolean().optional(), duration: z.string().max(100).optional(),
  history: z.string().max(2000).optional(), medications: z.string().max(1000).optional(), allergies: z.string().max(1000).optional(),
}).strict();
export const AssessmentSchema = z.object({
  summary: z.string().min(1).max(4000),
  possibleCauses: z.array(z.object({ name: z.string().max(250), whyConsidered: z.string().max(1000), whatDoesNotFitOrIsUnknown: z.string().max(1000) })).max(5),
  questionsToClarify: z.array(z.string().max(1000)).max(8),
  suggestedNextSteps: z.array(z.string().max(1000)).max(6),
  evidenceGaps: z.array(z.string().max(1000)).max(8),
  suggestedSpecialty: z.string().max(150),
  urgent: z.boolean(), urgentReason: z.string().max(1000), disclaimer: z.string().max(1000),
});
export const outputSchema = {
  type: "object", additionalProperties: false,
  properties: {
    summary: { type: "string" },
    possibleCauses: { type: "array", items: { type: "object", additionalProperties: false, properties: { name: { type: "string" }, whyConsidered: { type: "string" }, whatDoesNotFitOrIsUnknown: { type: "string" } }, required: ["name", "whyConsidered", "whatDoesNotFitOrIsUnknown"] } },
    questionsToClarify: { type: "array", items: { type: "string" } },
    suggestedNextSteps: { type: "array", items: { type: "string" } },
    evidenceGaps: { type: "array", items: { type: "string" } },
    suggestedSpecialty: { type: "string" }, urgent: { type: "boolean" }, urgentReason: { type: "string" }, disclaimer: { type: "string" },
  }, required: ["summary", "possibleCauses", "questionsToClarify", "suggestedNextSteps", "evidenceGaps", "suggestedSpecialty", "urgent", "urgentReason", "disclaimer"],
};
