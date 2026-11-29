/** City names explicitly present in approved doctors' saved practice addresses. */
export const PRACTICE_CITIES = [
  "Bandanwara", "Bhopal", "Ghatol", "Jeypore", "Khandwa", "Pune", "Satna",
];

export const extractPracticeCity = (address?: string | null): string | null => {
  if (!address) return null;
  return PRACTICE_CITIES.find((city) =>
    new RegExp(`\\b${city}\\b`, "i").test(address),
  ) ?? null;
};

/** City exploration only, not an Instant Clinic branch or a doctor listing. */
export const practiceCityMapUrl = (city: string): string | null => {
  if (!PRACTICE_CITIES.includes(city)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city}, India`)}`;
};