import { Stethoscope } from "lucide-react";

const cols = [
  { title: "Care", links: ["Urgent care", "Mental health", "Chronic care", "Pediatrics"] },
  { title: "Company", links: ["About", "Doctors", "Careers", "Press"] },
  { title: "Support", links: ["Help center", "Contact", "Insurance", "Privacy"] },
];

const Footer = () => (
  <footer className="bg-foreground text-background pt-20 pb-10">
    <div className="container">
      <div className="grid lg:grid-cols-5 gap-10 mb-16">
        <div className="lg:col-span-2">
          <a href="#" className="flex items-center gap-2.5">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-glow text-primary">
              <Stethoscope className="w-5 h-5" />
            </span>
            <span className="font-display text-xl font-semibold">Instant Clinic</span>
          </a>
          <p className="mt-5 text-background/60 max-w-sm leading-relaxed">
            Modern healthcare, on demand. Licensed in all 50 states. Care available 24/7/365.
          </p>
        </div>

        {cols.map((c) => (
          <div key={c.title}>
            <div className="font-semibold mb-4">{c.title}</div>
            <ul className="space-y-2.5">
              {c.links.map((l) => (
                <li key={l}>
                  <a href="#" className="text-background/60 hover:text-background transition-smooth text-sm">{l}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="pt-8 border-t border-background/10 flex flex-col sm:flex-row gap-4 justify-between text-sm text-background/50">
        <div>© {new Date().getFullYear()} Instant Clinic. All rights reserved.</div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-background">Terms</a>
          <a href="#" className="hover:text-background">Privacy</a>
          <a href="#" className="hover:text-background">HIPAA</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
