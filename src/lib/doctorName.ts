/** Saved names sometimes already start with "Dr" / "Dr." — strip it so the title is shown once. */
export const cleanDoctorName = (name?: string | null): string =>
  (name ?? "").trim().replace(/^(dr\.?\s+|dr\.)+/i, "").trim();

/** "Dr. <name>" with exactly one title, whatever was saved. */
export const drName = (name?: string | null): string => {
  const clean = cleanDoctorName(name);
  return clean ? "Dr. " + clean : "Dr.";
};
