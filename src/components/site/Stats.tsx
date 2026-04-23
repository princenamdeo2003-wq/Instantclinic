const stats = [
  { v: "4 min", l: "Average wait time" },
  { v: "850+", l: "Board-certified doctors" },
  { v: "98%", l: "Patient satisfaction" },
  { v: "24/7", l: "Always open" },
];

const Stats = () => (
  <section className="py-16 bg-primary text-primary-foreground">
    <div className="container grid grid-cols-2 lg:grid-cols-4 gap-8">
      {stats.map((s) => (
        <div key={s.l} className="text-center lg:text-left">
          <div className="font-display text-4xl lg:text-5xl font-semibold tracking-tight">{s.v}</div>
          <div className="mt-2 text-sm text-primary-foreground/70">{s.l}</div>
        </div>
      ))}
    </div>
  </section>
);

export default Stats;
