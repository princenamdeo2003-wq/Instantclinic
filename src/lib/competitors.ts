// Comparison / "alternative to X" landing pages.
// These are honest, factual comparison pages so that people searching for
// well-known Indian health platforms can also discover InstantClinic.

export type Competitor = {
  slug: string;
  name: string;
  /** Short neutral description of the other platform. */
  about: string;
  /** What people usually search for. */
  keywords: string[];
  /** Honest points where InstantClinic differs. */
  differences: { label: string; them: string; us: string }[];
  faqs: { q: string; a: string }[];
};

export const COMPETITORS: Competitor[] = [
  {
    slug: "practo",
    name: "Practo",
    about:
      "Practo is one of India's largest doctor discovery and online consultation platforms, widely used for appointment booking in metro cities.",
    keywords: [
      "practo alternative",
      "practo alternative india",
      "sites like practo",
      "practo vs instant clinic",
      "free doctor listing india",
      "online doctor consultation india",
    ],
    differences: [
      { label: "Listing cost for doctors", them: "Paid plans and subscriptions for better visibility", us: "Free profile for doctors and clinics, registration details shown" },
      { label: "Small-city coverage", them: "Strongest in metro cities", us: "Built for tier-2 and tier-3 cities like Satna and Bhopal" },
      { label: "Offline queue", them: "Clinic appointment booking", us: "Live token number tracking for offline visits" },
      { label: "Consultation", them: "In-app video consultation", us: "Secure in-site video consultation — nothing new to install" },
      { label: "Language", them: "English-first app experience", us: "Hindi-friendly — baat apni bhasha mein" },
      { label: "Hospitals & labs", them: "Doctor discovery and booking focus", us: "Doctors, hospitals and diagnostic labs listed together" },
      { label: "Doctor fee", them: "Platform-set consultation pricing", us: "Doctor sets their own consultation fee" },
    ],
    faqs: [
      { q: "Is InstantClinic a good Practo alternative in India?", a: "Yes. InstantClinic lets patients find doctors with registration details on their profiles and book online or offline appointments for free, and lets doctors and clinics list themselves without a paid subscription." },
      { q: "Do doctors pay to list on InstantClinic?", a: "No. Creating a doctor profile on InstantClinic is free. Doctors keep their own consultation fee." },
      { q: "Can I book an offline clinic visit?", a: "Yes. You can book an offline appointment and track your live token number so you know when it is your turn." },
    ],
  },
  {
    slug: "apollo-247",
    name: "Apollo 24|7",
    about:
      "Apollo 24|7 is the digital health arm of Apollo Hospitals, offering online consultations, medicine delivery and lab tests.",
    keywords: [
      "apollo 247 alternative",
      "apollo 24/7 alternative",
      "online doctor consultation app india",
      "apollo 247 vs instant clinic",
    ],
    differences: [
      { label: "Doctor network", them: "Mostly Apollo-affiliated doctors", us: "Independent local doctors and clinics, registration details shown" },
      { label: "Focus", them: "Pharmacy, labs and consultations", us: "Doctor discovery, appointments and offline queue" },
      { label: "Pricing", them: "Platform consultation fee", us: "Doctor's own fee — no platform markup" },
      { label: "Local clinics", them: "Limited independent clinic listings", us: "Hospitals and clinics can list and manage their own doctors" },
    ],
    faqs: [
      { q: "What is a good Apollo 24|7 alternative for local doctors?", a: "InstantClinic focuses on independent doctors and clinics near you, with registration details on profiles, including smaller cities, with free booking online or offline." },
      { q: "Does InstantClinic deliver medicines?", a: "No. InstantClinic is focused on doctor discovery, consultations and appointments. Your doctor's prescription is shared with you as a PDF." },
    ],
  },
  {
    slug: "tata-1mg",
    name: "Tata 1mg",
    about:
      "Tata 1mg is best known for online medicine ordering and lab tests, and also offers online doctor consultations.",
    keywords: [
      "1mg alternative",
      "tata 1mg alternative",
      "online doctor consultation instead of 1mg",
      "tata 1mg vs instant clinic",
    ],
    differences: [
      { label: "Primary use", them: "Medicines and diagnostics", us: "Doctor appointments — online and at the clinic" },
      { label: "Doctor profiles", them: "Panel doctors", us: "Full profiles with registration number and experience; verified badge where registration is checked" },
      { label: "Clinic visits", them: "Not the main focus", us: "Offline booking with live token tracking" },
    ],
    faqs: [
      { q: "Can I consult a doctor on InstantClinic instead of Tata 1mg?", a: "Yes. You can search doctors by specialty or city — registration details on every profile and start a secure in-site video consultation, or book an offline visit." },
    ],
  },
  {
    slug: "justdial-doctors",
    name: "Justdial doctors",
    about:
      "Justdial is a general local business directory where many clinics and doctors are listed alongside every other kind of business.",
    keywords: [
      "justdial alternative for doctors",
      "doctor directory india",
      "find doctor near me india",
      "justdial doctors alternative",
    ],
    differences: [
      { label: "Verification", them: "General business listings", us: "Medical registration number shown on every profile" },
      { label: "Booking", them: "Mostly phone calls", us: "Real appointment slots with confirmation" },
      { label: "Built for", them: "All businesses", us: "Healthcare only" },
    ],
    faqs: [
      { q: "Why use InstantClinic instead of a general directory?", a: "Every InstantClinic doctor profile shows the medical registration number, specialty and experience, and you can book a real appointment slot instead of only calling." },
    ],
  },
];

export const getCompetitor = (slug?: string) =>
  COMPETITORS.find((c) => c.slug === slug);
