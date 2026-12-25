import { Button } from "@/components/ui/button";
import { Menu, LayoutDashboard, Bell, MessageCircle, PhoneCall } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const nav = [
  { label: "Services", href: "/#services" },
  { label: "Labs", href: "/labs" },
  { label: "Jobs", href: "/jobs" },
  { label: "AI Health Assistant", href: "/health-assistant" },
  { label: "About", href: "/about" },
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
      <a
        href="tel:112"
        className="flex items-center justify-center gap-1.5 bg-red-600 px-3 py-1 text-center text-[11px] font-semibold leading-tight text-white hover:bg-red-700"
        aria-label="Medical emergency? Call 112. InstantClinic is not for emergencies."
      >
        <PhoneCall className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Emergency? Call 112 — InstantClinic is not for emergencies · आपातकाल में 112 पर कॉल करें</span>
      </a>
      <div className="container flex h-18 items-center justify-between py-4">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0 min-w-0" aria-label="InstantClinic home">
          <img
            src={logo}
            alt="InstantClinic logo"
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
            <Link key={n.label} to={n.href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth whitespace-nowrap">
              {n.label}
            </Link>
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

        <div className="flex items-center gap-1 md:hidden">
          <Link to={user ? dashHref : "/auth"} className="relative p-2 rounded-full hover:bg-secondary" aria-label="Notifications">
            <Bell className="w-6 h-6" />
            {user && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />}
          </Link>
          <Link to={user ? dashHref : "/auth"} className="p-2 rounded-full hover:bg-secondary" aria-label="Messages">
            <MessageCircle className="w-6 h-6" />
          </Link>
          <button onClick={() => setOpen(!open)} className="p-2 rounded-lg hover:bg-secondary" aria-label="Menu">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-border/50 bg-background">
          <div className="container py-4 flex flex-col gap-3">
            {nav.map((n) => (
              <Link key={n.label} to={n.href} className="py-2 text-sm font-medium" onClick={() => setOpen(false)}>{n.label}</Link>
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
