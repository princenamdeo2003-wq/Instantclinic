// Single source of truth for the "Verified Doctor" badge and for scrubbing
// contact details out of publicly displayed doctor bios.
//
// Badge rule (owner-approved 2026-12-25): a doctor is shown as verified ONLY
// when verification_status = 'verified' (set by admin after evidence review),
// or legacy mci_verified = true AND a real registration number is on file.
// A non-empty registration string alone (including 'na'/'NA' on lab listings)
// must never earn the badge. No "@/..." imports (prerender shares this code).

export type VerifiableDoctor = {
  verification_status?: string | null;
  mci_verified?: boolean | null;
  registration_no?: string | null;
  registration_council?: string | null;
};

const PLACEHOLDER_REGISTRATIONS = new Set([
  "", "na", "n/a", "nil", "none", "null", "-", "--", "pending", "tbd",
]);

/** True only for a registration number that could be a real council number. */
export const hasValidRegistrationNo = (reg?: string | null): boolean => {
  if (!reg) return false;
  const cleaned = String(reg).trim().toLowerCase().replace(/[\s.]+/g, "");
  return !PLACEHOLDER_REGISTRATIONS.has(cleaned) && /\d/.test(cleaned);
};

export const isVerifiedDoctor = (doc?: VerifiableDoctor | null): boolean => {
  if (!doc) return false;
  if (doc.verification_status === "verified") return true;
  return doc.mci_verified === true && hasValidRegistrationNo(doc.registration_no);
};

/**
 * Display-only scrub of phone/email/WhatsApp contact details from a bio.
 * The stored bio is unchanged; this only stops public pages (and SEO schema)
 * from publishing contact details that bypass the confirmed-appointment
 * WhatsApp privacy gate.
 */
export const scrubBioContacts = (bio?: string | null): string => {
  if (!bio) return "";
  return String(bio)
    // Emails
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "")
    // WhatsApp / tel links
    .replace(/(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|whatsapp\.com)\/\S+/gi, "")
    .replace(/tel:\+?[\d\s()-]+/gi, "")
    // Indian mobile numbers, with or without +91 / 0 prefix and separators
    .replace(/(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}\b/g, "")
    // Any remaining long digit run (10+ digits, separators allowed)
    .replace(/(?:\+?\d[\s()-]?){10,}\d/g, "")
    // Tidy leftover labels/punctuation from removed contacts
    .replace(/\b(?:call|whatsapp|phone|mobile|contact|email|reach(?:\s+me)?(?:\s+at)?)\s*(?:us\s*)?(?:on|at|:|-)?\s*(?=[.,;)\n]|$)/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .trim();
};
