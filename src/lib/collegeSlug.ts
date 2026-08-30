// Slug helper for medical college names from job_posts.college.
// Strips vacancy-suffix noise ("JR / SR VACANCY" etc.) so URLs stay clean.

export const collegeSlug = (college: string) =>
  college
    .toLowerCase()
    .replace(/\b(jr|sr|mo|vacancy|vacancies|notification)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/-+$/g, "");
