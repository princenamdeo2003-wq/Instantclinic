// Resolve the WhatsApp destination for a doctor.
// Prefers the doctor's dedicated WhatsApp number, falls back to their profile phone.
export const waDigits = (...candidates: (string | null | undefined)[]): string | null => {
  for (const c of candidates) {
    const digits = String(c ?? "").replace(/[^0-9]/g, "");
    if (digits.length >= 10) return digits;
  }
  return null;
};

export const waLink = (digits: string, message: string) =>
  `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
