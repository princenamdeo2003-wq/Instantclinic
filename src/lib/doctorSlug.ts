// Name-bearing URLs for doctor profiles so searches like
// "Dr Ramesh Kumar Instant Clinic" can match the URL itself.

export const slugifyName = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/^dr\.?\s+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** /d/{id}/dr-{name-slug} — falls back to /d/{id} when the name is unknown. */
export const doctorPath = (id: string, fullName?: string | null) => {
  const slug = fullName ? slugifyName(fullName) : "";
  return slug ? `/d/${id}/dr-${slug}` : `/d/${id}`;
};
