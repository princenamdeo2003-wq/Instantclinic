import { Heart, Brain, Activity, Salad, Shield, Sun } from "lucide-react";

const tips = [
  {
    icon: Heart,
    title: "Heart health",
    text: "30 minutes of brisk walking, 5 days a week can reduce heart disease risk by up to 35%.",
    tag: "Cardio",
  },
  {
    icon: Brain,
    title: "Mental wellness",
    text: "Practice 10 minutes of mindfulness daily — it lowers anxiety and improves sleep quality.",
    tag: "Mind",
  },
  {
    icon: Salad,
    title: "Balanced diet",
    text: "Fill half your plate with seasonal vegetables and fruits. Choose whole grains over refined.",
    tag: "Nutrition",
  },
  {
    icon: Activity,
    title: "Regular checkups",
    text: "Adults over 30 should screen blood pressure, sugar and cholesterol at least once a year.",
    tag: "Prevention",
  },
  {
    icon: Shield,
    title: "Vaccination",
    text: "Stay current with flu, tetanus and HPV vaccines — they prevent millions of illnesses yearly.",
    tag: "Immunity",
  },
  {
    icon: Sun,
    title: "Vitamin D",
    text: "15 minutes of morning sunlight supports bone health and boosts your mood naturally.",
    tag: "Wellness",
  },
];

const HealthAwareness = () => (
  <section id="awareness" className="py-24 lg:py-32 bg-gradient-soft">
    <div className="container">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">Health Awareness</p>
        <h2 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">
          Small habits, <span className="italic text-primary">healthier life</span>.
        </h2>
        <p className="mt-4 text-muted-foreground text-lg">
          Evidence-based tips from our doctors to help you stay well — every single day.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
        {tips.map((t) => (
          <article
            key={t.title}
            className="group p-7 rounded-3xl bg-card border border-border hover:shadow-elevated hover:-translate-y-1 transition-smooth"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-hero text-primary-foreground grid place-items-center shadow-soft group-hover:shadow-glow transition-smooth">
                <t.icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                {t.tag}
              </span>
            </div>
            <h3 className="font-display text-xl font-semibold mb-2">{t.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t.text}</p>
          </article>
        ))}
      </div>

      <div className="mt-12 text-center text-sm text-muted-foreground">
        Disclaimer: Educational content only — not a substitute for professional medical advice.
      </div>
    </div>
  </section>
);

export default HealthAwareness;
