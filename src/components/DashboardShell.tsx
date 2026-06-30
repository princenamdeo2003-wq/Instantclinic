import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Stethoscope, Bell, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

type NavItem = { to: string; label: string; icon?: ReactNode };

interface Notification {
  id: string;
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
  link: string | null;
}

export const DashboardShell = ({
  nav,
  title,
  children,
  showNotifications = true,
}: {
  nav: NavItem[];
  title: string;
  children: ReactNode;
  showNotifications?: boolean;
}) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const unread = notifs.filter((n) => !n.read).length;

  useEffect(() => {
    if (!user || !showNotifications) return;
    const load = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      setNotifs(data ?? []);
    };
    load();
    const channel = supabase
      .channel("notif-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, showNotifications]);

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  };

  const openNotification = async (n: Notification) => {
    if (!n.read) {
      await supabase.from("notifications").update({ read: true }).eq("id", n.id);
    }
    if (n.link) {
      if (/^https?:\/\//i.test(n.link)) window.location.href = n.link;
      else navigate(n.link);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-soft">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-hero text-primary-foreground shadow-soft">
                <Stethoscope className="w-4 h-4" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight hidden sm:inline">Instant Clinic</span>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-full text-sm font-medium transition-smooth ${
                      isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {showNotifications && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative" aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}>
                    <Bell className="w-5 h-5" />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold grid place-items-center shadow ring-2 ring-background animate-in zoom-in">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="flex items-center justify-between p-3 border-b">
                    <div className="font-semibold text-sm">Notifications</div>
                    {unread > 0 && (
                      <button onClick={markAllRead} className="text-xs text-primary hover:underline">Mark all read</button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifs.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">No notifications yet</div>
                    ) : (
                      notifs.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotification(n)}
                          className={`w-full text-left p-3 border-b last:border-0 hover:bg-muted/50 transition-colors ${!n.read ? "bg-primary/5" : ""}`}
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{n.title}</div>
                              {n.body && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-3">{n.body}</div>}
                              <div className="text-[11px] text-muted-foreground mt-1">
                                {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                              </div>
                            </div>
                            {!n.read && <Badge variant="default" className="text-[10px]">new</Badge>}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <Button variant="ghost" size="icon" onClick={handleSignOut} title="Sign out">
              <LogOut className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(!open)}>
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>
        {open && (
          <div className="md:hidden border-t bg-background">
            <div className="container py-3 flex flex-col gap-1">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium ${isActive ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="container py-8 lg:py-12">
        <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mb-8">{title}</h1>
        {children}
      </main>
    </div>
  );
};
