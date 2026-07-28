import { Button } from "@/components/ui/button";
import { Menu, LayoutDashboard } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const nav = [
  { label: "Services", href: "/#services" },
  { label: "How it works", href: "/#how" },
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog" },
  { label: "Awareness", href: "/#awareness" },
  { label: "Privacy", href: "/privacy" },
];

const Header = () => {
  const [open, setOpen] = useState(false);
  const { user, roles } = useAuth();
  const navigate = useNavigate();

  const dashHref = roles.includes("admin") ? "/admin"
    : roles.includes("doctor") ? "/doctor"
    : roles.includes("patient") ? "/patient"
    : "/onboarding";

  return (
    <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-md bg-background/75 border-b border-border/50">
      <div className="container flex h-18 items-center justify-between py-4">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0 min-w-0" aria-label="Instant Clinic home">
          <img
            src={logo}
            alt="Instant Clinic logo"
            width={44}
            height={44}
            className="w-11 h-11 shrink-0 rounded-xl object-contain shadow-soft group-hover:shadow-glow transition-smooth"
          />
          <span className="flex flex-col leading-none min-w-0">
            <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
              Instant<span className="text-primary">Clinic</span>
            </span>
            <span className="mt-0.5 block text-[8px] sm:text-[9px] font-medium tracking-wide text-muted-foreground whitespace-nowrap">
              <span className="sm:hidden">UDYAM-MP-40-0034929</span>
              <span className="hidden sm:inline">MSME Reg. UDYAM-MP-40-0034929</span>
            </span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-4 lg:gap-8 min-w-0">
          {nav.map((n) => (
            <a key={n.label} href={n.href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth whitespace-nowrap">
              {n.label}
            </a>
          ))}
        </nav>


        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              {roles.includes("patient") && (
                <Button variant="ghost" size="sm" onClick={() => navigate("/patient")}>Patient</Button>
              )}
              {roles.includes("doctor") && (
                <Button variant="ghost" size="sm" onClick={() => navigate("/doctor")}>Doctor</Button>
              )}
              {roles.includes("admin") && (
                <Button variant="ghost" size="sm" onClick={() => navigate("/admin")}>Admin</Button>
              )}
              <Button variant="hero" size="sm" className="rounded-full px-5" onClick={() => navigate(dashHref)}>
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>Sign in</Button>
              <Button variant="hero" size="sm" className="rounded-full px-5" onClick={() => navigate("/auth")}>Get started</Button>
            </>
          )}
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
            {user ? (
              <>
                {roles.includes("patient") && (
                  <Button variant="soft" className="rounded-full" onClick={() => { setOpen(false); navigate("/patient"); }}>Patient dashboard</Button>
                )}
                {roles.includes("doctor") && (
                  <Button variant="soft" className="rounded-full" onClick={() => { setOpen(false); navigate("/doctor"); }}>Doctor dashboard</Button>
                )}
                {roles.includes("admin") && (
                  <Button variant="soft" className="rounded-full" onClick={() => { setOpen(false); navigate("/admin"); }}>Admin console</Button>
                )}
                <Button variant="hero" className="rounded-full mt-1" onClick={() => { setOpen(false); navigate(dashHref); }}>Open dashboard</Button>
              </>
            ) : (
              <Button variant="hero" className="rounded-full mt-2" onClick={() => { setOpen(false); navigate("/auth"); }}>Get started</Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
