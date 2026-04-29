const items = [
  {
    quote: "Consulted a paediatrician at 1am when my son had high fever. Got a prescription within minutes and medicines from the local chemist by morning. Truly a blessing.",
    name: "Ananya Iyer",
    role: "Homemaker · Bengaluru, Karnataka",
  },
  {
    quote: "Booking a therapist used to feel impossible in my city. With Instant Clinic I finally found someone I trust — sessions from home, no awkward waiting rooms.",
    name: "Rohan Mehta",
    role: "Software Engineer · Pune, Maharashtra",
  },
  {
    quote: "My diabetes follow-ups are finally on track. Monthly video check-ins with my doctor and digital prescriptions on WhatsApp — paisa vasool!",
    name: "Sunita Sharma",
    role: "Schoolteacher · Jaipur, Rajasthan",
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
