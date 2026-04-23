const items = [
  {
    quote: "Saw a doctor in under five minutes at 2am with a sick toddler. Prescription was at our pharmacy by morning. Lifesaver.",
    name: "Maya R.",
    role: "Parent · Brooklyn, NY",
  },
  {
    quote: "I've finally found a therapist I click with — and I never have to leave my apartment. Booking is effortless.",
    name: "Daniel K.",
    role: "Designer · Austin, TX",
  },
  {
    quote: "My chronic care plan is actually working. Monthly check-ins keep me on track without endless waiting rooms.",
    name: "Priya S.",
    role: "Teacher · Seattle, WA",
  },
];

const Testimonials = () => (
  <section id="doctors" className="py-24 lg:py-32 bg-gradient-soft">
    <div className="container">
      <div className="max-w-2xl mb-14">
        <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">Patient stories</p>
        <h2 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">
          Loved by patients across the country.
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {items.map((t, i) => (
          <figure
            key={t.name}
            className="p-8 rounded-2xl bg-card border border-border shadow-soft flex flex-col"
          >
            <div className="text-accent text-2xl mb-4">★★★★★</div>
            <blockquote className="font-display text-lg leading-snug flex-1">
              "{t.quote}"
            </blockquote>
            <figcaption className="mt-6 pt-6 border-t border-border">
              <div className="font-semibold">{t.name}</div>
              <div className="text-sm text-muted-foreground">{t.role}</div>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  </section>
);

export default Testimonials;
