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