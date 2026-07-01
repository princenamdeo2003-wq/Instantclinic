// Rich per-specialty SEO metadata: synonyms, conditions treated,
// procedures, common patient search intents. Used to build meta tags
// and JSON-LD for /doctors/specialty/:specialty pages.

export type SpecialtyMeta = {
  /** Canonical display label used in copy. */
  label: string;
  /** Schema.org MedicalSpecialty value (see https://schema.org/MedicalSpecialty). */
  schemaSpecialty: string;
  /** Alternate names patients search for. */
  synonyms: string[];
  /** Conditions this specialist commonly treats. */
  conditions: string[];
  /** Procedures / services offered. */
  procedures: string[];
  /** One-line SEO description (<=155 chars ideal). */
  tagline: string;
};

const S = (m: SpecialtyMeta) => m;

// Slugified key → meta.
const DICT: Record<string, SpecialtyMeta> = {
  "general-physician": S({
    label: "General Physician",
    schemaSpecialty: "PrimaryCare",
    synonyms: ["family doctor", "GP", "internal medicine doctor", "MBBS doctor"],
    conditions: ["fever", "cold and cough", "flu", "diabetes", "hypertension", "thyroid", "infections", "weakness", "general checkup"],
    procedures: ["online consultation", "in-clinic visit", "digital prescription", "lab test recommendation", "follow-up care"],
    tagline: "Consult verified general physicians online for fever, infections, diabetes, BP and everyday health issues.",
  }),
  "pediatrician": S({
    label: "Pediatrician",
    schemaSpecialty: "Pediatric",
    synonyms: ["child specialist", "kids doctor", "baby doctor", "child health doctor"],
    conditions: ["newborn care", "child fever", "vaccination", "diarrhea", "cough and cold", "growth issues", "allergies"],
    procedures: ["online pediatric consultation", "vaccination advice", "growth monitoring", "newborn care", "nutrition guidance"],
    tagline: "Talk to verified pediatricians online for newborn care, fever, vaccination and child growth concerns.",
  }),
  "dermatologist": S({
    label: "Dermatologist",
    schemaSpecialty: "Dermatology",
    synonyms: ["skin doctor", "skin specialist", "cosmetologist", "hair doctor"],
    conditions: ["acne", "pimples", "hair fall", "dandruff", "eczema", "psoriasis", "fungal infection", "pigmentation", "rash"],
    procedures: ["online skin consultation", "acne treatment plan", "hair loss consult", "pigmentation care", "cosmetic advice"],
    tagline: "Consult verified dermatologists online for acne, hair fall, pigmentation, eczema and cosmetic skin care.",
  }),
  "gynecologist": S({
    label: "Gynecologist",
    schemaSpecialty: "Gynecologic",
    synonyms: ["obstetrician", "women's doctor", "OB-GYN", "gynaecologist"],
    conditions: ["irregular periods", "PCOS", "PCOD", "pregnancy", "fertility", "menopause", "white discharge", "UTI"],
    procedures: ["online gynecology consultation", "pregnancy care", "PCOS treatment plan", "fertility guidance", "period tracking"],
    tagline: "Consult verified gynecologists online for periods, PCOS, pregnancy, fertility and women's health issues.",
  }),
  "cardiologist": S({
    label: "Cardiologist",
    schemaSpecialty: "Cardiovascular",
    synonyms: ["heart doctor", "heart specialist"],
    conditions: ["chest pain", "high blood pressure", "cholesterol", "palpitations", "heart failure", "arrhythmia"],
    procedures: ["online cardiology consultation", "ECG interpretation", "BP management", "cholesterol plan", "post-cardiac care"],
    tagline: "Consult verified cardiologists online for chest pain, high BP, cholesterol and heart-health follow-ups.",
  }),
  "neurologist": S({
    label: "Neurologist",
    schemaSpecialty: "Neurologic",
    synonyms: ["brain doctor", "nerve specialist"],
    conditions: ["migraine", "headache", "epilepsy", "stroke", "seizures", "vertigo", "numbness", "parkinson"],
    procedures: ["online neurology consultation", "migraine treatment", "epilepsy follow-up", "second opinion"],
    tagline: "Consult verified neurologists online for migraines, headaches, epilepsy, vertigo and nerve-related issues.",
  }),
  "orthopedic": S({
    label: "Orthopedic",
    schemaSpecialty: "Musculoskeletal",
    synonyms: ["orthopaedic surgeon", "bone doctor", "joint specialist"],
    conditions: ["back pain", "knee pain", "joint pain", "fracture", "arthritis", "sports injury", "slip disc"],
    procedures: ["online orthopedic consultation", "post-surgery follow-up", "physiotherapy advice", "second opinion on X-ray/MRI"],
    tagline: "Consult verified orthopedic doctors online for back, knee, joint pain, fractures and post-surgery follow-up.",
  }),
  "psychiatrist": S({
    label: "Psychiatrist",
    schemaSpecialty: "Psychiatric",
    synonyms: ["mental health doctor", "depression doctor", "anxiety specialist"],
    conditions: ["depression", "anxiety", "insomnia", "OCD", "bipolar", "stress", "panic attack", "ADHD"],
    procedures: ["online psychiatric consultation", "therapy referral", "medication management", "sleep disorder care"],
    tagline: "Speak with verified psychiatrists online for depression, anxiety, sleep and mental-health support.",
  }),
  "ent": S({
    label: "ENT",
    schemaSpecialty: "Otolaryngologic",
    synonyms: ["ear nose throat doctor", "ENT specialist", "otolaryngologist"],
    conditions: ["ear pain", "hearing loss", "sinusitis", "tonsillitis", "vertigo", "snoring", "throat infection"],
    procedures: ["online ENT consultation", "sinus care", "hearing evaluation guidance", "post-op ENT follow-up"],
    tagline: "Consult verified ENT specialists online for ear pain, sinusitis, hearing loss, throat and voice issues.",
  }),
  "gastroenterologist": S({
    label: "Gastroenterologist",
    schemaSpecialty: "Gastroenterologic",
    synonyms: ["stomach doctor", "GI specialist", "liver doctor"],
    conditions: ["acidity", "gas", "IBS", "constipation", "diarrhea", "fatty liver", "ulcer", "piles"],
    procedures: ["online gastro consultation", "diet plan", "endoscopy report review", "chronic care follow-up"],
    tagline: "Consult verified gastroenterologists online for acidity, IBS, constipation, fatty liver and gut health.",
  }),
  "endocrinologist": S({
    label: "Endocrinologist",
    schemaSpecialty: "Endocrine",
    synonyms: ["diabetes doctor", "hormone specialist", "thyroid doctor"],
    conditions: ["diabetes", "thyroid", "obesity", "PCOS", "vitamin D deficiency", "hormonal imbalance"],
    procedures: ["online endocrinology consultation", "diabetes management", "thyroid follow-up", "hormone report review"],
    tagline: "Consult verified endocrinologists online for diabetes, thyroid, PCOS, obesity and hormonal disorders.",
  }),
  "urologist": S({
    label: "Urologist",
    schemaSpecialty: "Urologic",
    synonyms: ["kidney doctor", "urinary specialist"],
    conditions: ["kidney stones", "UTI", "prostate issues", "erectile dysfunction", "male infertility"],
    procedures: ["online urology consultation", "kidney stone care", "prostate follow-up"],
    tagline: "Consult verified urologists online for kidney stones, UTI, prostate care and male sexual health.",
  }),
  "dentist": S({
    label: "Dentist",
    schemaSpecialty: "Dentistry",
    synonyms: ["dental surgeon", "tooth doctor"],
    conditions: ["tooth pain", "cavity", "gum problems", "bad breath", "sensitivity", "braces query"],
    procedures: ["online dental consultation", "treatment plan review", "post-procedure care", "orthodontics guidance"],
    tagline: "Consult verified dentists online for tooth pain, cavities, gum issues and treatment-plan second opinions.",
  }),
  "ophthalmologist": S({
    label: "Ophthalmologist",
    schemaSpecialty: "Ophthalmologic",
    synonyms: ["eye doctor", "eye specialist"],
    conditions: ["eye pain", "red eye", "dry eyes", "cataract", "glaucoma", "vision problems"],
    procedures: ["online eye consultation", "post-op eye care", "prescription review"],
    tagline: "Consult verified eye specialists online for redness, dryness, vision issues and post-op eye care.",
  }),
  "pulmonologist": S({
    label: "Pulmonologist",
    schemaSpecialty: "Pulmonary",
    synonyms: ["lung doctor", "chest specialist", "respiratory doctor"],
    conditions: ["asthma", "COPD", "chronic cough", "breathlessness", "sleep apnea", "tuberculosis follow-up"],
    procedures: ["online pulmonology consultation", "asthma care plan", "inhaler guidance"],
    tagline: "Consult verified pulmonologists online for asthma, chronic cough, breathlessness and lung disorders.",
  }),
  "oncologist": S({
    label: "Oncologist",
    schemaSpecialty: "Oncologic",
    synonyms: ["cancer doctor", "cancer specialist"],
    conditions: ["cancer screening", "second opinion", "chemotherapy follow-up", "supportive care"],
    procedures: ["online oncology consultation", "second-opinion report review", "care coordination"],
    tagline: "Consult verified oncologists online for second opinions, cancer follow-ups and supportive care.",
  }),
  "nephrologist": S({
    label: "Nephrologist",
    schemaSpecialty: "RenalMedicine",
    synonyms: ["kidney specialist"],
    conditions: ["chronic kidney disease", "high creatinine", "dialysis follow-up", "kidney stones"],
    procedures: ["online nephrology consultation", "CKD follow-up", "dialysis care coordination"],
    tagline: "Consult verified nephrologists online for kidney disease, high creatinine and CKD follow-ups.",
  }),
  "rheumatologist": S({
    label: "Rheumatologist",
    schemaSpecialty: "Rheumatologic",
    synonyms: ["arthritis doctor", "joint pain specialist"],
    conditions: ["rheumatoid arthritis", "lupus", "gout", "back pain", "autoimmune conditions"],
    procedures: ["online rheumatology consultation", "biologic therapy follow-up", "joint pain assessment"],
    tagline: "Consult verified rheumatologists online for arthritis, lupus, gout and autoimmune joint conditions.",
  }),
  "diabetologist": S({
    label: "Diabetologist",
    schemaSpecialty: "Endocrine",
    synonyms: ["diabetes specialist", "sugar doctor"],
    conditions: ["type 1 diabetes", "type 2 diabetes", "pre-diabetes", "gestational diabetes", "insulin adjustment"],
    procedures: ["online diabetes consultation", "insulin titration", "diet and lifestyle plan"],
    tagline: "Consult verified diabetologists online for sugar management, insulin plans and diabetes complications.",
  }),
};

export const getSpecialtyMeta = (slug: string, fallbackLabel: string): SpecialtyMeta => {
  const key = slug.toLowerCase();
  if (DICT[key]) return DICT[key];
  // heuristic: match by first token
  const alt = Object.keys(DICT).find((k) => key.startsWith(k) || k.startsWith(key));
  if (alt) return DICT[alt];
  return {
    label: fallbackLabel,
    schemaSpecialty: "Medicine",
    synonyms: [`${fallbackLabel} doctor`, `${fallbackLabel} specialist`],
    conditions: [],
    procedures: ["online consultation", "in-clinic visit", "digital prescription", "follow-up care"],
    tagline: `Consult verified ${fallbackLabel} specialists online. Book a video or in-clinic visit with instant confirmation.`,
  };
};
