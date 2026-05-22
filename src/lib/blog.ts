export const BLOG_CATEGORIES = [
  "Diabetes",
  "PCOS",
  "Mental Health",
  "Heart Health",
  "Emergency Care",
  "General Medicine",
  "Child Health",
  "Nutrition",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export const WHATSAPP_NUMBER = "919999999999"; // admin can change later
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi Instant Clinic, I'd like to consult a doctor."
)}`;

export type BlogFAQ = { question: string; answer: string };

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  category: string;
  focus_keyword: string | null;
  meta_title: string | null;
  meta_description: string | null;
  faqs: BlogFAQ[];
  author_name: string;
  author_credentials: string | null;
  reading_time: number;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export const estimateReadingTime = (text: string) => {
  const words = text.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};
