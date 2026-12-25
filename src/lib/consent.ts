// Versioned patient consent for InstantClinic.
//
// Bump CONSENT_VERSION whenever the consent wording below changes in a
// material way. Every recorded consent row stores the version the patient
// actually saw, so old rows stay meaningful after the text changes.

export const CONSENT_VERSION = "2026-12-25-v1";

export const GRIEVANCE_EMAIL = "instantclinic@instantclinic.online";
export const EMERGENCY_NUMBER = "112";

export type ConsentType =
  | "terms_privacy"
  | "telemedicine"
  | "privacy_data"
  | "video_call"
  | "marketing";

export const CONSENT_TYPES: ConsentType[] = [
  "terms_privacy",
  "telemedicine",
  "privacy_data",
  "video_call",
  "marketing",
];

export interface ConsentState {
  telemedicine: boolean;
  privacy: boolean;
  guardian: boolean;
  marketing: boolean;
}

export const EMPTY_CONSENT: ConsentState = {
  telemedicine: false,
  privacy: false,
  guardian: false,
  marketing: false,
};

/** Booking / joining a call requires telemedicine + privacy + 18+/guardian. */
export const isConsentComplete = (c: ConsentState): boolean =>
  c.telemedicine && c.privacy && c.guardian;

/** Payload sent to the book-appointment edge function for server enforcement. */
export const consentPayload = (c: ConsentState) => ({
  telemedicine: c.telemedicine,
  privacy: c.privacy,
  guardianDeclaration: c.guardian,
  marketingOptIn: c.marketing,
  version: CONSENT_VERSION,
});

// ---------------------------------------------------------------------------
// Consent wording (plain language, English + Hindi)
// ---------------------------------------------------------------------------

export const TELEMEDICINE_CONSENT_EN: string[] = [
  "I understand this is a teleconsultation (online video or in-clinic visit booked through InstantClinic) with the doctor named on this booking, and I confirm the patient details I have given are correct.",
  "I understand the doctor cannot physically examine me online, so the consultation has limits. The doctor may ask me to visit a clinic or hospital in person, or to get tests done, before deciding treatment.",
  "Calls are not recorded by default. I will not record the call without telling the doctor first.",
  "Prescriptions are issued only if the doctor finds it safe and permitted for teleconsultation. Some medicines cannot be prescribed online.",
  "InstantClinic is NOT for emergencies. In an emergency I will call 112 or go to the nearest hospital immediately instead of waiting for this appointment.",
];

export const TELEMEDICINE_CONSENT_HI: string[] = [
  "मैं समझता/समझती हूँ कि यह टेलीकंसल्टेशन (ऑनलाइन वीडियो या InstantClinic से बुक की गई क्लिनिक विज़िट) इस बुकिंग पर बताए गए डॉक्टर के साथ है, और मेरे द्वारा दी गई मरीज़ की जानकारी सही है।",
  "मैं समझता/समझती हूँ कि डॉक्टर ऑनलाइन शारीरिक जांच नहीं कर सकते, इसलिए इस परामर्श की सीमाएँ हैं। डॉक्टर इलाज तय करने से पहले मुझे क्लिनिक/अस्पताल जाने या जांच कराने को कह सकते हैं।",
  "कॉल डिफ़ॉल्ट रूप से रिकॉर्ड नहीं होती। मैं डॉक्टर को बताए बिना कॉल रिकॉर्ड नहीं करूँगा/करूँगी।",
  "दवाई का पर्चा (प्रिस्क्रिप्शन) तभी मिलेगा जब डॉक्टर इसे सुरक्षित और टेलीकंसल्टेशन के नियमों के अनुसार सही समझें। कुछ दवाइयाँ ऑनलाइन नहीं दी जा सकतीं।",
  "InstantClinic आपातकाल (emergency) के लिए नहीं है। आपातकाल में मैं इस अपॉइंटमेंट का इंतज़ार करने के बजाय तुरंत 112 पर कॉल करूँगा/करूँगी या नज़दीकी अस्पताल जाऊँगा/जाऊँगी।",
];

export const PRIVACY_CONSENT_EN =
  "I agree that InstantClinic and my treating doctor may collect and use my personal and health information (details I share, booking reason, records I upload, prescriptions) to provide my consultation, as described in the Privacy Policy. I can withdraw this consent later by emailing instantclinic@instantclinic.online or using the Grievance page — withdrawal will not affect care already provided, and records may be kept where the law requires.";
export const PRIVACY_CONSENT_HI =
  "मैं सहमत हूँ कि InstantClinic और मेरे डॉक्टर मेरी व्यक्तिगत और स्वास्थ्य जानकारी (मेरी दी जानकारी, बुकिंग का कारण, अपलोड किए रिकॉर्ड, प्रिस्क्रिप्शन) का उपयोग मेरे परामर्श के लिए कर सकते हैं, जैसा Privacy Policy में बताया गया है। मैं बाद में instantclinic@instantclinic.online पर ईमेल करके या Grievance पेज से यह सहमति वापस ले सकता/सकती हूँ — इससे पहले दी गई चिकित्सा प्रभावित नहीं होगी, और कानून के अनुसार रिकॉर्ड रखे जा सकते हैं।";

export const GUARDIAN_DECLARATION_EN =
  "I declare that the patient is 18 years or older, OR I am the parent/legal guardian of the patient and I consent to this consultation on their behalf.";
export const GUARDIAN_DECLARATION_HI =
  "मैं घोषणा करता/करती हूँ कि मरीज़ की उम्र 18 वर्ष या उससे अधिक है, या मैं मरीज़ का माता-पिता/कानूनी अभिभावक हूँ और उनकी ओर से इस परामर्श के लिए सहमति देता/देती हूँ।";

export const MARKETING_CONSENT_EN =
  "Optional: send me health tips, offers and updates from InstantClinic by email/WhatsApp. I can opt out any time. (Not required for booking.)";
export const MARKETING_CONSENT_HI =
  "वैकल्पिक: मुझे InstantClinic से स्वास्थ्य सुझाव, ऑफर और अपडेट ईमेल/WhatsApp पर भेजें। मैं कभी भी बंद कर सकता/सकती हूँ। (बुकिंग के लिए ज़रूरी नहीं है।)";

export const TERMS_CONSENT_EN =
  "I am 18 years or older (or a parent/legal guardian using this account for a minor) and I agree to the Terms & Conditions and Privacy Policy.";
export const TERMS_CONSENT_HI =
  "मेरी उम्र 18 वर्ष या उससे अधिक है (या मैं नाबालिग के लिए माता-पिता/कानूनी अभिभावक के रूप में यह खाता उपयोग कर रहा/रही हूँ) और मैं Terms & Conditions व Privacy Policy से सहमत हूँ।";

// ---------------------------------------------------------------------------
// Emergency red-flag check on free-text booking reasons.
// Simple keyword screen: shows a warning, never hard-blocks a booking.
// ---------------------------------------------------------------------------

const RED_FLAG_PATTERNS: RegExp[] = [
  /chest\s*(pain|tightness|pressure|heaviness)/i,
  /pain\s+in\s+(the\s+)?chest/i,
  /seene\s*(mein|me|mai)?\s*dard/i,
  /chha?ati\s*(mein|me|mai)?\s*dard/i,
  /सीने\s*में\s*दर्द/,
  /छाती\s*में\s*दर्द/,
  /can'?t\s+breathe|cannot\s+breathe|difficulty\s+breathing|trouble\s+breathing|shortness\s+of\s+breath|breathless|gasping|blue\s+lips/i,
  /saans\s*(nahi|nahin|phool|ruk)/i,
  /dam\s+ghut/i,
  /सांस\s*(नहीं|फूल|रुक)/,
  /stroke|face\s+droop|slurred\s+speech|one[-\s]?sided\s+weakness|sudden\s+weakness|arm\s+(is\s+)?weak/i,
  /unconscious|not\s+waking|not\s+responding|passed\s+out|fainted|fainting|collapsed/i,
  /behosh/i,
  /बेहोश/,
  /seizure|convulsions?|\bfits\b/i,
  /दौरा|मिर्गी/,
  /severe\s+bleeding|heavy\s+bleeding|bleeding\s+won'?t\s+stop|vomiting\s+blood|coughing\s+blood/i,
  /khoon\s*(beh|ki\s+ulti)/i,
  /खून\s*(बह|की\s*उल्टी)/,
  /suicidal|kill\s+myself|self[-\s]?harm|want\s+to\s+die|end\s+my\s+life/i,
  /आत्महत्या/,
  /throat\s+swelling|tongue\s+swelling|severe\s+allergic|anaphylaxis/i,
  /bleeding\s+in\s+pregnancy|pregnan(t|cy).{0,30}bleeding/i,
  /heart\s+attack/i,
  /दिल\s*का\s*दौरा/,
];

/** True if the free-text reason mentions a possible emergency symptom. */
export const hasEmergencyRedFlag = (text: string | null | undefined): boolean => {
  if (!text) return false;
  return RED_FLAG_PATTERNS.some((re) => re.test(text));
};

// ---------------------------------------------------------------------------
// Recording consent (graceful degradation)
// ---------------------------------------------------------------------------

export interface ConsentRecordInput {
  userId: string | null | undefined;
  appointmentId?: string | null;
  consentType: ConsentType;
  guardianDeclaration?: boolean;
}

export interface ConsentRecordResult {
  stored: "db" | "local";
}

const LOCAL_KEY = "ic_consent_records_v1";

const storeLocally = (row: Record<string, unknown>) => {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    list.push(row);
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(-50)));
  } catch {
    /* localStorage unavailable — nothing more we can do client-side */
  }
};

/**
 * Insert a consent row into patient_consents. NEVER throws and never blocks
 * the booking/call: if the table is not applied on the live DB yet (or the
 * insert fails for any reason) the record is kept in localStorage and a
 * console warning is logged.
 */
export const recordConsent = async (
  input: ConsentRecordInput,
): Promise<ConsentRecordResult> => {
  const row = {
    user_id: input.userId ?? null,
    appointment_id: input.appointmentId ?? null,
    consent_type: input.consentType,
    version: CONSENT_VERSION,
    guardian_declaration: input.guardianDeclaration ?? false,
    created_at: new Date().toISOString(),
  };
  if (!input.userId) {
    console.warn("[consent] no signed-in user; storing consent locally", row.consent_type);
    storeLocally(row);
    return { stored: "local" };
  }
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    // patient_consents is not in the generated Database types until the
    // migration is applied and types are regenerated.
    const { error } = await (supabase as any).from("patient_consents").insert({
      user_id: row.user_id,
      appointment_id: row.appointment_id,
      consent_type: row.consent_type,
      version: row.version,
      guardian_declaration: row.guardian_declaration,
    });
    if (error) throw error;
    return { stored: "db" };
  } catch (err) {
    console.warn(
      "[consent] patient_consents insert failed (migration may not be applied yet); storing locally instead",
      err,
    );
    storeLocally(row);
    return { stored: "local" };
  }
};
