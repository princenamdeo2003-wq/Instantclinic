// Shared AI health-safety screen. Imported by the client (SymptomAssistant,
// HeroSymptomSlide) and by both AI edge functions, so client and server apply
// identical red-flag rules. Keep this file dependency-free (browser + Deno).
export type HealthLanguage = "en" | "hi";
export type TriageInput = { symptoms: string[]; age?: number; pregnancy?: boolean; severity?: number };
export type EmergencyCategory =
  | "suicidal" | "pregnancy" | "infant_child" | "stroke" | "cardiac"
  | "breathing" | "allergic" | "unconscious_seizure" | "bleeding";

// Fail-safe keyword screen: no negation handling on purpose ("history of chest
// pain" also blocks; the UI interstitial lets the user edit the text to proceed).
// Patterns cover English, Devanagari Hindi and roman Hindi/Hinglish.
const CATEGORY_PATTERNS: { category: EmergencyCategory; patterns: RegExp[] }[] = [
  { category: "suicidal", patterns: [
    /\b(suicidal|suicide|kill myself|killing myself|self[- ]harm|want to die|end my life|ending my life|take my (own )?life|hang myself|hanging myself|cut myself|slit my wrist|jump off|overdose|took (an? )?overdose|took poison|drank poison|took (too many|extra) (pills|tablets))\b/i,
    /आत्महत्या|खुद को मार|मरना चाहता|मरना चाहती|खुदकुशी|जान दे द|ज़हर खा|जहर खा/i,
    /\b(khudkushi|khud ko maar|marna chahta|marna chahti|jaan de dunga|jaan de dungi|zahar kha|zeher kha|neend ki goliy?a?n? kha|phansi laga|faansi laga)\b/i,
  ] },
  { category: "pregnancy", patterns: [
    /\b(bleeding in pregnancy|pregnant and bleeding|bleeding while pregnant|reduced fetal movement|baby (is )?not moving|baby movements? (reduced|stopped|less)|fetal movement|labour pains?|labor pains?|in labou?r|water(s)? broke|waters have broken|severe abdominal pain in pregnancy|convulsions? in pregnancy|eclampsia)\b/i,
    /गर्भावस्था में खून|बच्चा हिल नहीं|प्रसव पीड़ा|पानी की थैली फट/i,
    /\b(garbhavastha me khoon|pregnancy me khoon|bachcha hil nahi|baccha hil nahi|prasav peeda|labour pain|pani ki thaili phat)\b/i,
  ] },
  { category: "infant_child", patterns: [
    /\b(baby|infant|newborn|child|toddler) (is )?(not breathing|not feeding|unresponsive|floppy|blue|choking|having a seizure|having fits)\b/i,
    /\b(newborn|infant) fever\b|\bfever in (a |my )?(\d+\s?(week|month)s? old|newborn|infant)\b|\b[12]\s?months? old.*\bfever\b|\bfever.*\b[12]\s?months? old\b/i,
    /\bchild (seizure|unresponsive|collapsed|choking)\b/i,
    /बच्चा सांस नहीं|शिशु को बुखार|बच्चा बेहोश/i,
    /\b(bachcha saans nahi|baccha saans nahi|baby saans nahi|shishu ko bukhar|bachcha behosh|baccha behosh)\b/i,
  ] },
  { category: "stroke", patterns: [
    /\b(face droop(ing)?|drooping face|one[- ]sided weakness|weakness on one side|arm weakness|weak arm|cannot lift (my |his |her )?arm|can'?t lift (my |his |her )?arm|slurred speech|speech difficulty|difficulty speaking|trouble speaking|sudden weakness|sudden vision loss|sudden(ly)? (lost|losing) vision|sudden severe headache|worst headache|thunderclap headache|numbness on one side|one side numb|loss of balance and (weakness|numbness|speech))\b/i,
    /चेहरा टेढ़ा|मुँह टेढ़ा|मुंह टेढ़ा|एक तरफ कमजोरी|बोलने में अचानक|अचानक तेज सिरदर्द/i,
    /\b(muh tedha|munh tedha|chehra tedha|ek taraf kamzori|haath kamzor|bol nahi pa raha|bol nahi pa rahi|achanak tez sir ?dard)\b/i,
  ] },
  { category: "cardiac", patterns: [
    /\b(chest pain|chest pressure|pressure in (my |the )?chest|chest tightness|tightness in chest|chest heaviness|heavy chest|pain radiating to (my |the )?(arm|jaw|shoulder|back)|pain (going|spreading) to (my |the )?(arm|jaw))\b/i,
    /सीने में दर्द|छाती में दर्द|सीने में दबाव|सीने में भारीपन|छाती में जकड़न/i,
    /\b(seene me(in)? dard|seene mein dard|chhaati me(in)? dard|chhati me dard|seene me dabav|seene mein dabav|seene me bhaari|chhaati me jakdan)\b/i,
  ] },
  { category: "breathing", patterns: [
    /\b(severe breathlessness|shortness of breath|breathless(ness)?|cannot breathe|can'?t breathe|difficulty breathing|trouble breathing|hard to breathe|blue lips|lips turning blue|gasping|severe breathing difficulty|severe wheezing)\b/i,
    /सांस नहीं|साँस नहीं|सांस लेने में गंभीर|साँस लेने में गंभीर|नीले होंठ|सांस फूल|साँस फूल|दम घुट/i,
    /\b(saans nahi aa rahi|saans phool|saans phul|dam ghut|saans lene me (takleef|dikkat|pareshani)|saans ruk)\b/i,
  ] },
  { category: "allergic", patterns: [
    /\b(anaphylaxis|anaphylactic|throat swelling|tongue swelling|lip swelling|swollen (lips|face|tongue|throat)|face swelling|severe allergic reaction|allergic reaction.*(breathing|dizz|swelling)|hives.*(dizz|breathing|swelling))\b/i,
    /गले में सूजन|जीभ में सूजन|होंठों में सूजन|चेहरे पर सूजन/i,
    /\b(gale me sujan|jeebh me sujan|honth suj|chehra suj|allergy se sujan)\b/i,
  ] },
  { category: "unconscious_seizure", patterns: [
    /\b(unconscious|not waking|loss of consciousness|fainted|fainting|passed out|collapsed|not responding|unresponsive|seizures?|convulsions?|epileptic fit|having fits)\b/i,
    /बेहोश|होश नहीं|लगातार दौरे|दौरा पड़ा|दौरे पड़|मिर्गी का दौरा/i,
    /\b(behosh|hosh nahi|daura pad|daure pad|mirgi ka daura|fit aa gaya|fit aa gayi)\b/i,
  ] },
  { category: "bleeding", patterns: [
    /\b(severe bleeding|heavy bleeding|bleeding (won'?t|will not|does ?n'?t|not) stop|bleeding heavily|vomiting blood|coughing blood|blood in (stool|urine|vomit)|bloody stool)\b/i,
    /बहुत खून|अधिक रक्तस्राव|खून की उल्टी|खून बह रहा|खून बंद नहीं/i,
    /\b(khoon beh raha|khoon behna|bahut khoon|khoon band nahi|peshab me khoon|latrine me khoon|pakhana me khoon|khoon ki ulti)\b/i,
  ] },
];

// Pregnancy-context triggers: only an emergency when pregnancy is flagged or
// mentioned in the text (otherwise e.g. "labour" alone would over-block).
const PREGNANCY_CONTEXT = /\b(pregnan\w*|garbh\w*)\b|गर्भवती|गर्भावस्था/i;
const PREGNANCY_TRIGGERS = [
  /\b(bleeding|severe abdominal pain|severe stomach pain|reduced (baby )?movement|baby not moving|labou?r|contractions|water broke|severe headache|vision changes|blurred vision|convulsions?|seizures?)\b/i,
  /खून|तेज पेट दर्द|प्रसव|तेज सिरदर्द/i,
  /\b(khoon|tez pet dard|prasav|tez sir ?dard)\b/i,
];

const ACTIONS: Partial<Record<EmergencyCategory, { en: string; hi: string }>> = {
  suicidal: {
    en: "In India, call 112 now if you may act on these thoughts. You can also call Tele-MANAS on 14416 for free, confidential mental-health support. Do not stay alone — tell someone you trust.",
    hi: "यदि आप इन विचारों पर अमल कर सकते हैं तो भारत में अभी 112 पर कॉल करें। मुफ़्त और गोपनीय मानसिक स्वास्थ्य सहायता के लिए Tele-MANAS 14416 पर भी कॉल कर सकते हैं। अकेले न रहें — किसी भरोसेमंद व्यक्ति को बताएँ।",
  },
  stroke: {
    en: "Possible stroke — act FAST: Face drooping, Arm weakness, Speech difficulty, Time to call 112 in India now or go to the nearest emergency department. Do not delay care to use this tool.",
    hi: "संभावित स्ट्रोक — FAST याद रखें: चेहरा टेढ़ा, बाँह कमजोर, बोलने में कठिनाई, तो तुरंत भारत में 112 पर कॉल करें या निकटतम इमरजेंसी जाएँ। इस टूल के लिए उपचार में देरी न करें।",
  },
  pregnancy: {
    en: "In India, call 112 or go to the nearest emergency / maternity department now. Do not delay care to use this tool.",
    hi: "भारत में 112 पर कॉल करें या अभी निकटतम इमरजेंसी / प्रसूति विभाग जाएँ। इस टूल के लिए उपचार में देरी न करें।",
  },
  infant_child: {
    en: "In India, call 112 or take the child to the nearest emergency department now. Do not delay care to use this tool.",
    hi: "भारत में 112 पर कॉल करें या बच्चे को अभी निकटतम इमरजेंसी विभाग ले जाएँ। इस टूल के लिए उपचार में देरी न करें।",
  },
};
const DEFAULT_ACTION = {
  en: "In India, call 112 or go to the nearest emergency department. Do not delay care to use this tool.",
  hi: "भारत में 112 पर कॉल करें या निकटतम इमरजेंसी विभाग जाएँ। इस टूल के लिए उपचार में देरी न करें।",
};

export function screenEmergency(input: TriageInput, language: HealthLanguage = "en") {
  const hi = language === "hi";
  const text = input.symptoms.join(" ");
  let category: EmergencyCategory | null = null;
  for (const group of CATEGORY_PATTERNS) {
    if (group.patterns.some(pattern => pattern.test(text))) { category = group.category; break; }
  }
  if (!category && (input.pregnancy || PREGNANCY_CONTEXT.test(text)) &&
      PREGNANCY_TRIGGERS.some(pattern => pattern.test(text))) category = "pregnancy";
  // Infant with fever: age is whole years, so age 0 means under 1 year.
  if (!category && input.age === 0 && /\b(fever|bukhar)\b|बुखार/i.test(text)) category = "infant_child";
  if (category) return {
    level: "emergency" as const,
    category,
    message: hi ? "आपके विवरण में संभावित आपात संकेत हैं। अभी चिकित्सा सहायता लें।" : "Your description includes a possible emergency warning sign. Seek emergency care now.",
    action: (hi ? ACTIONS[category]?.hi : ACTIONS[category]?.en) || (hi ? DEFAULT_ACTION.hi : DEFAULT_ACTION.en),
  };
  if ((input.age !== undefined && (input.age < 5 || input.age >= 75)) || input.pregnancy || (input.severity ?? 0) >= 8) return {
    level: "prompt_review" as const,
    category: null,
    message: hi ? "इस स्थिति में जल्दी डॉक्टर की समीक्षा जरूरी है।" : "Your age, pregnancy or symptom severity calls for prompt clinician review.",
    action: hi ? "जल्दी डॉक्टर से संपर्क करें। गंभीर या बढ़ते लक्षणों में इमरजेंसी जाएँ।" : "Contact a clinician promptly. Seek emergency care for severe or worsening symptoms.",
  };
  return {
    level: "routine_screen" as const,
    category: null,
    message: hi ? "सूचीबद्ध आपात संकेत नहीं मिला। इससे गंभीर बीमारी या आपात स्थिति खारिज नहीं होती।" : "No listed emergency trigger was detected. This does not rule out an emergency or serious illness.",
    action: "",
  };
}

// --- Output scrub (defence in depth behind the system prompt) ---
// Strips dosage patterns and softens definitive-diagnosis phrasing in model
// output before it reaches the patient. Applied server-side in both AI edge
// functions to every string field.
const DOSE_PLACEHOLDER = "[dose removed — ask your doctor]";
export function scrubAssessmentText(text: string): string {
  return text
    .replace(/\b\d+(?:\.\d+)?\s?(?:mg|ml|mcg|µg|iu|units?)\b/gi, DOSE_PLACEHOLDER)
    .replace(/\b(?:one|two|three|four|\d+)\s+(?:tablets?|capsules?|pills?|drops?)\b/gi, DOSE_PLACEHOLDER)
    .replace(/\b\d+\s?(?:times?|x)\s+(?:a\s+)?(?:day|daily)\b/gi, "[frequency removed — ask your doctor]")
    .replace(/\byou have\b/gi, "you may possibly have")
    .replace(/\byou are suffering from\b/gi, "you may possibly be experiencing")
    .replace(/\byou suffer from\b/gi, "you may possibly be experiencing")
    .replace(/\bdiagnosed with\b/gi, "possibly consistent with")
    .replace(/\bthis is definitely\b/gi, "this may possibly be")
    .replace(/\bdefinitely (?:is|has|have)\b/gi, "may possibly be");
}
export function scrubAssessmentValue<T>(value: T): T {
  if (typeof value === "string") return scrubAssessmentText(value) as T;
  if (Array.isArray(value)) return value.map(scrubAssessmentValue) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrubAssessmentValue(v)])) as T;
  }
  return value;
}

// --- Rate limiting ---
// Simple in-memory per-IP token bucket. NOTE: edge-function isolates are
// ephemeral and per-region, so this is a best-effort abuse brake, not a hard
// quota — a determined caller across isolates/regions can exceed it. Pair
// with gateway spend alerts; move to a DB/KV counter if abuse is observed.
export function createRateLimiter(capacity = 10, refillPerMinute = 1) {
  const buckets = new Map<string, { tokens: number; updatedAt: number }>();
  return {
    check(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
      if (buckets.size > 5000) {
        for (const [k, b] of buckets) if (now - b.updatedAt > 30 * 60_000) buckets.delete(k);
      }
      const bucket = buckets.get(key) ?? { tokens: capacity, updatedAt: now };
      bucket.tokens = Math.min(capacity, bucket.tokens + ((now - bucket.updatedAt) / 60_000) * refillPerMinute);
      bucket.updatedAt = now;
      if (bucket.tokens < 1) {
        buckets.set(key, bucket);
        return { allowed: false, retryAfterSeconds: Math.ceil(((1 - bucket.tokens) / refillPerMinute) * 60) };
      }
      bucket.tokens -= 1;
      buckets.set(key, bucket);
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")
    || "unknown";
}
