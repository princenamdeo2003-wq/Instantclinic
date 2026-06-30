import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Live count of unread chat messages for a given appointment, addressed to the
 * current user (i.e. sent by the other party and not yet marked read).
 *
 * Re-fetches on realtime INSERT/UPDATE for the appointment and exposes
 * `markSeen()` for the UI to optimistically zero the badge when the chat opens.
 */
export const useUnreadMessages = (appointmentId: string, enabled = true) => {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled || !user || !appointmentId) return;
    let cancelled = false;

    const load = async () => {
      const { count: c } = await supabase
        .from("appointment_messages")
        .select("id", { count: "exact", head: true })
        .eq("appointment_id", appointmentId)
        .neq("sender_id", user.id)
        .is("read_at", null);
      if (!cancelled) setCount(c ?? 0);
    };
    load();

    const ch = supabase
      .channel(`unread-${appointmentId}-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointment_messages", filter: `appointment_id=eq.${appointmentId}` },
        load,
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [appointmentId, user, enabled]);

  return { count, markSeen: () => setCount(0) };
};
