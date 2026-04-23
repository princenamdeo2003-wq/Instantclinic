import { Button } from "@/components/ui/button";
import { Stethoscope, Menu } from "lucide-react";
import { useState } from "react";

const nav = [
  { label: "Services", href: "#services" },
  { label: "How it works", href: "#how" },
  { label: "Doctors", href: "#doctors" },
  { label: "Pricing", href: "#pricing" },
];

const Header = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-md bg-background/75 border-b border-border/50">
      <div className="container flex h-18 items-center justify-between py-4">
        <a href="#" className="flex items-center gap-2.5 group">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-gradient-hero text-primary-foreground shadow-soft group-hover:shadow-glow transition-smooth">
            <Stethoscope className="w-5 h-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">
            Instant<span className="text-primary">Clinic</span>
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-8">
          {nav.map((n) => (
            <a key={n.label} href={n.href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Button variant="ghost" size="sm">Sign in</Button>
          <Button variant="hero" size="sm" className="rounded-full px-5">Book a visit</Button>
        </div>

        <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg hover:bg-secondary" aria-label="Menu">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-border/50 bg-background">
          <div className="container py-4 flex flex-col gap-3">
            {nav.map((n) => (
              <a key={n.label} href={n.href} className="py-2 text-sm font-medium" onClick={() => setOpen(false)}>{n.label}</a>
            ))}
            <Button variant="hero" className="rounded-full mt-2">Book a visit</Button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
