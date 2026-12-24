import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Video, X, BellRing } from "lucide-react";

// In-app "doctor/patient is waiting" banner + browser notification + slot reminder.
// Listens to the existing notifications table (realtime) for consult-join rows
// created by the notify_consult_join RPC, and checks upcoming confirmed
// appointments for a 15-minute reminder. No SMS/WhatsApp/push service involved.
type Banner = { id: string; title: string; body: string | null; link: string };

export default function ConsultJoinWatcher() {
  const { user } = useAuth();
  const [banner, setBanner] = useState<Banner | null>(null);
  const [askPermission, setAskPermission] = useState(false);
  const remindedRef = useRef<Set<string>>(new Set());

  const showBrowserNotification = (title: string, body: string, link: string) => {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        const n = new Notification(title, { body, tag: link });
        n.onclick = () => { window.focus(); window.location.href = link; };
      }
    } catch { /* unsupported */ }
  };

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`consult-join-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload: any) => {
          const n = payload.new;
          if (n?.link?.startsWith("/consult/")) {
            setBanner({ id: n.id, title: n.title, body: n.body, link: n.link });
            showBrowserNotification(n.title, n.body ?? "Tap to join the video call.", n.link);
          }
        },
      )
      .subscribe();

    const checkUpcoming = async () => {
      const now = new Date();
      const soon = new Date(now.getTime() + 15 * 60 * 1000);
      const [{ data: pat }, { data: doc }] = await Promise.all([
        supabase.from("patients").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("doctors").select("id").eq("user_id", user.id).maybeSingle(),
      ]);
      const queries: any[] = [];
      if (pat) queries.push(supabase.from("appointments").select("id, scheduled_at").eq("patient_id", pat.id).eq("status", "confirmed").neq("visit_type", "clinic").gte("scheduled_at", now.toISOString()).lte("scheduled_at", soon.toISOString()));
      if (doc) queries.push(supabase.from("appointments").select("id, scheduled_at").eq("doctor_id", doc.id).eq("status", "confirmed").neq("visit_type", "clinic").gte("scheduled_at", now.toISOString()).lte("scheduled_at", soon.toISOString()));
      for (const q of queries) {
        const { data } = await q;
        for (const a of data ?? []) {
          if (remindedRef.current.has(a.id)) continue;
          remindedRef.current.add(a.id);
          const mins = Math.max(1, Math.round((new Date(a.scheduled_at).getTime() - Date.now()) / 60000));
          const b = { id: `rem-${a.id}`, title: "Video consultation soon", body: `Your InstantClinic video call starts in about ${mins} minute${mins > 1 ? "s" : ""}.`, link: `/consult/${a.id}` };
          setBanner(b);
          showBrowserNotification(b.title, b.body, b.link);
          if ("Notification" in window && Notification.permission === "default") setAskPermission(true);
        }
      }
    };
    void checkUpcoming();
    const timer = setInterval(checkUpcoming, 60 * 1000);
    return () => { supabase.removeChannel(channel); clearInterval(timer); };
  }, [user]);

  if (!user) return null;
  return (
    <>
      {banner && (
        <div className="fixed top-3 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 z-[70] rounded-2xl bg-emerald-700 text-white shadow-2xl p-4 flex items-start gap-3 animate-in slide-in-from-top-4">
          <span className="grid place-items-center w-10 h-10 rounded-full bg-white/20 shrink-0"><Video className="w-5 h-5" /></span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm">{banner.title}</div>
            {banner.body && <div className="text-xs text-white/85 mt-0.5">{banner.body}</div>}
            <Link to={banner.link} onClick={() => setBanner(null)}>
              <Button size="sm" className="mt-2 bg-white text-emerald-800 hover:bg-emerald-50 rounded-full">Join Video Call</Button>
            </Link>
            {askPermission && "Notification" in window && Notification.permission === "default" && (
              <button
                className="ml-2 mt-2 text-xs underline underline-offset-2 inline-flex items-center gap-1"
                onClick={async () => { await Notification.requestPermission(); setAskPermission(false); }}
              >
                <BellRing className="w-3.5 h-3.5" /> Enable browser alerts
              </button>
            )}
          </div>
          <button aria-label="Dismiss" onClick={() => setBanner(null)} className="text-white/80 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
      )}
    </>
  );
}
