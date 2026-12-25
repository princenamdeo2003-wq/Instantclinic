// Search titles, descriptions and landing copy shared by the pages and the
// build-time static HTML (prerender.plugin.ts). Keep this file free of React
// and "@/..." imports so the build plugin can load it.

export const SITE = "https://www.instantclinic.online";
export const BRAND = "InstantClinic";

export type Faq = { q: string; a: string };
export type LandingSection = {
  heading: string;
  body?: string;
  items?: string[];
  ordered?: boolean;
  /** "specialties" lists the specialties of the doctors actually shown on the page. */
  dynamicLinks?: "specialties";
  link?: { to: string; label: string };
  note?: string;
};
export type LandingPage = {
  path: string;
  crumb: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: LandingSection[];
  faqs: Faq[];
};

export const PAGE_META = {
  home: {
    path: "/",
    title: "Online Doctor Consultation — Verified Doctors, Hindi Mein Baat Karo | InstantClinic",
    description:
      "Doctors se online consultation book karo — registration details profile par, verified badge jahan registration checked hai. Hindi mein baat, fee pehle clear, secure in-site video consult. Bhopal samet poore India ke doctors.",
  },
  doctors: {
    path: "/doctors",
    title: "Verified Doctors Online — Fee Dekho, Slot Book Karo | InstantClinic",
    description:
      "Specialty aur city ke hisaab se doctor chuno — registration details profile par dikhti hain. Fee, language aur slot pehle dekho, phir online ya in-clinic appointment book karo.",
  },
  onlineConsultation: {
    path: "/online-consultation",
    title: "Online Doctor Consultation India — Secure Video, Fee Clear | InstantClinic",
    description:
      "Ghar baithe doctor se secure in-site video par consultation — registration details profile par. Report dikhao, digital prescription pao. Fee booking se pehle saaf dikhti hai.",
  },
  forDoctors: {
    path: "/for-doctors",
    title: "Doctors ke Liye Free Listing — Patients Paao, Fee Khud Set Karo | InstantClinic",
    description:
      "Apni free doctor profile banao, apni fee khud set karo aur online patients paao. Koi listing charge nahi, apni registration details ke saath profile shuru karo.",
  },
} as const;

export const BHOPAL_LANDING: LandingPage = {
  path: "/doctors/in/bhopal",
  crumb: "Bhopal",
  title: "Doctors in Bhopal — Book Online Consultation | InstantClinic",
  description:
    "Bhopal mein doctors se online ya in-clinic consultation book karo — registration details profile par. Endocrinology, diabetes, thyroid, general physician. Hindi mein baat, fee clear.",
  h1: "Bhopal ke Verified Doctors — Online Consultation Book Karo",
  intro:
    "Bhopal mein doctor dhoondhna ab asaan hai. InstantClinic par aap doctors se ghar baithe online consultation le sakte hain, ya in-clinic appointment book kar sakte hain. Diabetes, thyroid aur hormone ki problems ke liye endocrinology specialist, aur roz ki beemariyon ke liye general physician — sab ek jagah. Baat Hindi ya English, jaise aapko comfortable ho. Consultation fee booking se pehle saaf dikhti hai, koi hidden charge nahi.",
  sections: [
    {
      heading: "Bhopal mein kaun se doctors milenge?",
      body: "Bhopal ke jo doctors InstantClinic par listed hain, unki specialty neeche di gayi hai. Specialty chunkar us field ke doctors dekh sakte hain.",
      dynamicLinks: "specialties",
    },
    {
      heading: "Online consultation kaise kaam karta hai?",
      ordered: true,
      items: [
        "Doctor chuno — profile par fee aur qualification dekho.",
        "Slot book karo.",
        "Secure in-site video par doctor se baat karo.",
        "Digital prescription pao.",
      ],
    },
    {
      heading: "Diabetes aur thyroid ke liye specialist",
      body: "Sugar, thyroid ya hormone se judi problem ke liye endocrinology ke doctor se consultation le sakte hain.",
      link: { to: "/doctors/specialty/endocrinology", label: "Endocrinologist se online consultation" },
    },
  ],
  faqs: [
    {
      q: "Bhopal mein doctor ki consultation fee kitni hai?",
      a: "Har doctor ki fee uski profile par likhi hoti hai, aur booking se pehle total amount dikhta hai.",
    },
    {
      q: "Kya main doctor se Hindi mein baat kar sakta hoon?",
      a: "Haan, zyadaatar doctors Hindi aur English dono mein baat karte hain. Doctor ki profile par language dekh sakte hain.",
    },
    {
      q: "Kya online consultation ke baad prescription milta hai?",
      a: "Haan, consultation ke baad digital prescription aapke phone par milta hai.",
    },
    {
      q: "Diabetes ya thyroid ke liye kaun sa doctor dikhayein?",
      a: "Diabetes aur thyroid ke liye endocrinologist specialist hote hain. Bhopal mein aap Dr Prince Namdeo (MBBS, GMC Bhopal) se InstantClinic par book kar sakte hain.",
    },
    {
      q: "Bhopal mein diabetes/thyroid ke liye endocrinologist kaun hai?",
      a: "Dr Prince Namdeo (MBBS, GMC Bhopal), InstantClinic ke founder, Bhopal aur online diabetes, thyroid aur hormone problems ke liye consult karte hain. Unki profile aur fee InstantClinic par dikhti hai; dusre listed endocrinology doctors bhi wahi milenge.",
    },
    {
      q: "Appointment kaise book karein?",
      a: "Doctor ki profile kholo, slot chuno aur booking confirm karo.",
    },
  ],
};

export const ENDOCRINOLOGY_LANDING: LandingPage = {
  path: "/doctors/specialty/endocrinology",
  crumb: "Endocrinology",
  title: "Endocrinologist Online — Diabetes & Thyroid Specialist | InstantClinic",
  description:
    "Diabetes, thyroid, PCOS aur hormone problems ke liye endocrinologist se online consultation. Dr Prince Namdeo, MBBS GMC Bhopal. Hindi mein report samjho.",
  h1: "Endocrinologist se Online Consultation — Diabetes, Thyroid, Hormone",
  intro:
    "Sugar control nahi ho raha? Thyroid ki dawai chal rahi hai lekin report normal nahi aa rahi? Weight badh raha hai aur wajah samajh nahi aa rahi? Ye sab hormone se judi problems hain, aur inke specialist ko endocrinologist kehte hain. InstantClinic par aap ghar baithe endocrinologist se online consultation le sakte hain — apni reports dikhao, dawai samjho, aur sahi ilaaj ka plan banao.",
  sections: [
    {
      heading: "Endocrinologist kin problems ka ilaaj karta hai?",
      items: [
        "Diabetes — Type 1 aur Type 2",
        "Thyroid — hypothyroid aur hyperthyroid",
        "PCOS",
        "Obesity (motapa)",
        "Vitamin D ki kami",
        "Hormone imbalance",
      ],
    },
    {
      heading: "Kab dikhana chahiye?",
      items: [
        "Sugar baar-baar high aa rahi ho",
        "Thyroid report abnormal ho",
        "Weight achanak badh ya ghat raha ho",
        "Bahut pyaas lagna ya baar-baar peshab aana",
        "Hamesha thakaan rehna",
        "Baal zyada jhadna",
      ],
    },
    {
      heading: "Consultation mein kya hoga?",
      items: [
        "HbA1c aur TSH jaisi reports ka review",
        "Dawai ki dose ka adjustment",
        "Diet aur lifestyle ki salah",
        "Follow-up ka plan",
      ],
      note: "Ye jaankari samajhne ke liye hai; ilaaj doctor se hi lein.",
    },
  ],
  faqs: [
    {
      q: "Diabetes ke liye kaun sa doctor best hai?",
      a: "Diabetes ke liye endocrinologist dikhana sahi rehta hai — ye insulin aur hormone ke specialist hote hain.",
    },
    {
      q: "Kya thyroid report online dikha sakte hain?",
      a: "Haan. Apni TSH, T3 aur T4 report share karein; doctor report dekhkar dawai ki dose sahi karega.",
    },
    {
      q: "Kya online consultation mein dawai badli ja sakti hai?",
      a: "Haan. Doctor aapki report aur symptoms dekhkar dawai badal sakta hai aur digital prescription deta hai.",
    },
    {
      q: "HbA1c kitna hona chahiye?",
      a: "Zyadaatar logon ke liye HbA1c ka target 7% se neeche hota hai. Aapke liye sahi target doctor confirm karega.",
    },
    {
      q: "Bhopal mein endocrinologist se online consultation kaise milega?",
      a: "InstantClinic par Dr Prince Namdeo (MBBS, GMC Bhopal) Bhopal aur online diabetes/thyroid consultation dete hain — profile par fee dekho, slot book karo, video par reports dikhao.",
    },
    {
      q: "PCOS ke liye endocrinologist ko dikhayein ya gynecologist ko?",
      a: "Dono ka role hai. Hormone, weight aur insulin ki problem ke liye endocrinologist; periods aur fertility ke liye gynecologist.",
    },
  ],
};

export const landingFor = (mode: string, slug?: string | null): LandingPage | null => {
  if (mode === "city" && slug === "bhopal") return BHOPAL_LANDING;
  if (mode === "specialty" && slug === "endocrinology") return ENDOCRINOLOGY_LANDING;
  return null;
};

export const slugifyFilter = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The site founder's own profile leads the Bhopal and endocrinology lists. */
export const founderFirst = <T extends { full_name?: string | null }>(list: T[]): T[] => {
  const isFounder = (d: T) => /^(dr\.?\s+)?prince\s+namdeo$/i.test((d.full_name ?? "").trim());
  return [...list.filter(isFounder), ...list.filter((d) => !isFounder(d))];
};

export const faqSchema = (faqs: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

export const breadcrumbListSchema = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: `${SITE}${it.path}`,
  })),
});
