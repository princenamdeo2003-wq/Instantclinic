export type HealthLanguage = "en" | "hi";
export type TriageInput = { symptoms: string[]; age?: number; pregnancy?: boolean; severity?: number };
const emergencyPatterns = [
  /\b(chest pain|chest pressure|tightness in chest)\b|सीने में दर्द|छाती में दर्द|सीने में दबाव/i,
  /\b(severe breathlessness|cannot breathe|can't breathe|blue lips|gasping|severe breathing difficulty)\b|सांस नहीं|साँस नहीं|सांस लेने में गंभीर|साँस लेने में गंभीर|नीले होंठ/i,
  /\b(face droop|one[- ]sided weakness|slurred speech|sudden weakness)\b|चेहरा टेढ़ा|एक तरफ कमजोरी|बोलने में अचानक/i,
  /\b(unconscious|not waking|loss of consciousness|seizure lasting)\b|बेहोश|होश नहीं|लगातार दौरे/i,
  /\b(severe bleeding|vomiting blood|coughing blood)\b|बहुत खून|अधिक रक्तस्राव|खून की उल्टी/i,
  /\b(suicidal|kill myself|self[- ]harm|want to die)\b|आत्महत्या|खुद को मार|मरना चाहता|मरना चाहती/i,
  /\b(anaphylaxis|throat swelling|tongue swelling|severe allergic reaction)\b|गले में सूजन|जीभ में सूजन/i,
];
export function screenEmergency(input: TriageInput, language: HealthLanguage = "en") {
  const hi = language === "hi";
  if (emergencyPatterns.some(pattern => pattern.test(input.symptoms.join(" ")))) return {
    level: "emergency" as const,
    message: hi ? "आपके विवरण में संभावित आपात संकेत हैं। अभी चिकित्सा सहायता लें।" : "Your description includes a possible emergency warning sign. Seek emergency care now.",
    action: hi ? "भारत में 112 पर कॉल करें या निकटतम इमरजेंसी विभाग जाएँ। इस टूल के लिए उपचार में देरी न करें।" : "In India, call 112 or go to the nearest emergency department. Do not delay care to use this tool.",
  };
  if ((input.age !== undefined && (input.age < 5 || input.age >= 75)) || input.pregnancy || (input.severity ?? 0) >= 8) return {
    level: "prompt_review" as const,
    message: hi ? "इस स्थिति में जल्दी डॉक्टर की समीक्षा जरूरी है।" : "Your age, pregnancy or symptom severity calls for prompt clinician review.",
    action: hi ? "जल्दी डॉक्टर से संपर्क करें। गंभीर या बढ़ते लक्षणों में इमरजेंसी जाएँ।" : "Contact a clinician promptly. Seek emergency care for severe or worsening symptoms.",
  };
  return {
    level: "routine_screen" as const,
    message: hi ? "सूचीबद्ध आपात संकेत नहीं मिला। इससे गंभीर बीमारी या आपात स्थिति खारिज नहीं होती।" : "No listed emergency trigger was detected. This does not rule out an emergency or serious illness.",
    action: "",
  };
}
