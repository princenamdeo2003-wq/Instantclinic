import { Link, useLocation } from "react-router-dom";
import { FlaskConical, Sparkles, Stethoscope, User, Video } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

/**
 * Instagram-style fixed bottom navigation (mobile only).
 * Stays pinned to the footer while scrolling; desktop keeps the top header.
 * Page content gets bottom padding in App so nothing hides behind it.
 */
const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { user, roles } = useAuth();

  const profileHref = !user
    ? "/auth"
    : roles.includes("admin")
      ? "/admin"
      : roles.includes("doctor")
        ? "/doctor"
        : roles.includes("patient")
          ? "/patient"
          : "/onboarding";

  const items = [
    { label: "Doctor", href: "/doctors", icon: Stethoscope, active: pathname.startsWith("/doctors") || pathname.startsWith("/d/") },
    { label: "Labs", href: "/labs", icon: FlaskConical, active: pathname.startsWith("/labs") || pathname.startsWith("/lab/") },
    { label: "AI Symptom Checker", href: "/health-assistant", icon: Sparkles, active: pathname.startsWith("/health-assistant") },
    { label: "Profile", href: profileHref, icon: User, active: ["/patient", "/doctor", "/admin", "/auth", "/onboarding"].some((p) => pathname.startsWith(p)) },
  ];

  const renderItem = (item: (typeof items)[number]) => (
    <Link
      key={item.label}
      to={item.href}
      aria-label={item.label}
      aria-current={item.active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] leading-tight font-medium transition-colors",
        item.active ? "text-primary" : "text-muted-foreground",
      )}
    >
      <item.icon className="h-6 w-6" strokeWidth={item.active ? 2.4 : 1.8} />
      <span className="max-w-full truncate px-0.5">{item.label === "AI Symptom Checker" ? "AI Checker" : item.label}</span>
    </Link>
  );

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-background/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-end px-1">
        {renderItem(items[0])}
        {renderItem(items[1])}
        <Link
          to="/online-consultation"
          aria-label="Consult now"
          aria-current={pathname.startsWith("/online-consultation") ? "page" : undefined}
          className="relative flex flex-col items-center justify-end pb-1.5"
        >
          <span className="absolute -top-7 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elevated ring-4 ring-background">
            <Video className="h-6 w-6" />
            <span className="text-[9px] font-semibold leading-tight">Consult</span>
            <span className="text-[9px] font-semibold leading-tight">Now</span>
          </span>
          <span className="h-6" aria-hidden="true" />
        </Link>
        {renderItem(items[2])}
        {renderItem(items[3])}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
