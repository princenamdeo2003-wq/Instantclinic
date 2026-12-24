/** City names explicitly present in approved doctors' saved practice addresses. */
export const PRACTICE_CITIES = [
  "Bandanwara", "Bhopal", "Ghatol", "Jeypore", "Khandwa", "Pune", "Satna",
];

/** Neighbourhoods the owner confirmed belong to a practice city; they never get a page of their own. */
const NEIGHBOURHOOD_CITY: Record<string, string> = { Indrapuri: "Bhopal" };

export const extractPracticeCity = (address?: string | null): string | null => {
  if (!address) return null;
  const has = (name: string) => new RegExp(`\\b${name}\\b`, "i").test(address);
  const city = PRACTICE_CITIES.find(has);
  if (city) return city;
  const area = Object.keys(NEIGHBOURHOOD_CITY).find(has);
  return area ? NEIGHBOURHOOD_CITY[area] : null;
};

/** City exploration only, not an InstantClinic branch or a doctor listing. */
export const practiceCityMapUrl = (city: string): string | null => {
  if (!PRACTICE_CITIES.includes(city)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city}, India`)}`;
};