import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, CheckCheck, Loader2, Send } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { toast } from "sonner";

type Msg = {
  id: string;
  appointment_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  delivered_at: string | null;
  read_at: string | null;
};

const PAGE_SIZE = 30;

export const AppointmentChat = ({
  open,
  onOpenChange,
  appointmentId,
  counterpartName,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  appointmentId: string;
  counterpartName: string;
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Msg[]>([]);
  const cancelledRef = useRef(false);

  // Keep a ref in sync so async callbacks read the latest state without re-subscribing.
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const upsertMessages = useCallback((incoming: Msg[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      let changed = false;
      for (const m of incoming) {
        const existing = map.get(m.id);
        if (!existing) {
          map.set(m.id, m);
          changed = true;
        } else if (
          existing.delivered_at !== m.delivered_at ||
          existing.read_at !== m.read_at ||
          existing.body !== m.body
        ) {
          map.set(m.id, { ...existing, ...m });
          changed = true;
        }
      }
      if (!changed) return prev;
      return Array.from(map.values()).sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    cancelledRef.current = false;
    setLoading(true);
    setMessages([]);
    setHasMore(false);

    (async () => {
      // Fetch the most recent page (descending), then reverse for display.
      const { data, error } = await supabase
        .from("appointment_messages")
        .select("*")
        .eq("appointment_id", appointmentId)
        .order("created_at", { ascending: false })
        .limit(PAGE_SIZE + 1);
      if (cancelledRef.current) return;
      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }
      const rows = data ?? [];
      const more = rows.length > PAGE_SIZE;
      const page = (more ? rows.slice(0, PAGE_SIZE) : rows).reverse();
      setMessages(page);
      setHasMore(more);
      setLoading(false);
    })();

    let realtimeConnected = false;
    const ch = supabase
      .channel(`appt-chat-${appointmentId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "appointment_messages", filter: `appointment_id=eq.${appointmentId}` },
        (payload) => upsertMessages([payload.new as Msg]),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "appointment_messages", filter: `appointment_id=eq.${appointmentId}` },
        (payload) => upsertMessages([payload.new as Msg]),
      )
      .subscribe((status) => {
        realtimeConnected = status === "SUBSCRIBED";
      });

    // Polling fallback: refresh the most recent page so we pick up new messages
    // and receipt updates (delivered_at / read_at) even if websockets are blocked.
    const pollRecent = async () => {
      if (cancelledRef.current || document.hidden) return;
      const { data, error } = await supabase
        .from("appointment_messages")
        .select("*")
        .eq("appointment_id", appointmentId)
        .order("created_at", { ascending: false })
        .limit(PAGE_SIZE);
      if (cancelledRef.current || error || !data) return;
      upsertMessages([...data].reverse());
    };

    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(async () => {
        await pollRecent();
        if (!cancelledRef.current) schedule();
      }, realtimeConnected ? 15000 : 4000);
    };
    schedule();

    const onVisible = () => {
      if (!document.hidden) pollRecent();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelledRef.current = true;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(ch);
    };
  }, [open, appointmentId, upsertMessages]);

  // Auto-scroll to bottom only when a new message arrives at the end (not when loading older).
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (!loadingOlder) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [lastId, loadingOlder]);

  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasMore) return;
    const oldest = messagesRef.current[0];
    if (!oldest) return;
    setLoadingOlder(true);
    const container = scrollRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;
    const prevScrollTop = container?.scrollTop ?? 0;

    const { data, error } = await supabase
      .from("appointment_messages")
      .select("*")
      .eq("appointment_id", appointmentId)
      .lt("created_at", oldest.created_at)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE + 1);

    if (error) {
      toast.error(error.message);
      setLoadingOlder(false);
      return;
    }
    const rows = data ?? [];
    const more = rows.length > PAGE_SIZE;
    const older = (more ? rows.slice(0, PAGE_SIZE) : rows).reverse();
    setHasMore(more);
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const additions = older.filter((m) => !seen.has(m.id));
      return [...additions, ...prev];
    });

    // Preserve scroll position so the user stays anchored to where they were.
    requestAnimationFrame(() => {
      if (container) {
        container.scrollTop = prevScrollTop + (container.scrollHeight - prevScrollHeight);
      }
      setLoadingOlder(false);
    });
  }, [appointmentId, hasMore, loadingOlder]);

  // Auto-load older when the user scrolls near the top.
  const onScroll = useCallback(() => {
    if (!hasMore || loadingOlder || loading) return;
    const el = scrollRef.current;
    if (el && el.scrollTop < 60) loadOlder();
  }, [hasMore, loadingOlder, loading, loadOlder]);

  // Mark counterpart messages as delivered (when chat mounts) and as read (when visible).
  useEffect(() => {
    if (!open || !user || loading) return;
    const now = new Date().toISOString();
    const visible = !document.hidden;

    const undelivered = messages.filter((m) => m.sender_id !== user.id && !m.delivered_at).map((m) => m.id);
    const unread = visible
      ? messages.filter((m) => m.sender_id !== user.id && !m.read_at).map((m) => m.id)
      : [];

    if (unread.length) {
      supabase
        .from("appointment_messages")
        .update({ read_at: now, delivered_at: now })
        .in("id", unread)
        .then(({ error }) => {
          if (!error) {
            setMessages((prev) =>
              prev.map((m) => (unread.includes(m.id) ? { ...m, read_at: m.read_at ?? now, delivered_at: m.delivered_at ?? now } : m)),
            );
          }
        });
    } else if (undelivered.length) {
      supabase
        .from("appointment_messages")
        .update({ delivered_at: now })
        .in("id", undelivered)
        .then(({ error }) => {
          if (!error) {
            setMessages((prev) =>
              prev.map((m) => (undelivered.includes(m.id) ? { ...m, delivered_at: m.delivered_at ?? now } : m)),
            );
          }
        });
    }
  }, [open, user, loading, messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || !user) return;
    setSending(true);
    const { error } = await supabase
      .from("appointment_messages")
      .insert({ appointment_id: appointmentId, sender_id: user.id, body });
    setSending(false);
    if (error) toast.error(error.message);
    else setText("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 gap-0 max-h-[85vh] flex flex-col">
        <DialogHeader className="p-4 border-b">
          <DialogTitle>Chat with {counterpartName}</DialogTitle>
        </DialogHeader>
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[300px] bg-muted/30"
        >
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : (
            <>
              {hasMore && (
                <div className="flex justify-center pb-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={loadOlder}
                    disabled={loadingOlder}
                  >
                    {loadingOlder ? (
                      <><Loader2 className="w-3 h-3 animate-spin mr-2" /> Loading…</>
                    ) : (
                      "Load older messages"
                    )}
                  </Button>
                </div>
              )}
              {messages.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-8">
                  No messages yet. Say hello 👋
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                          mine
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-background border rounded-bl-sm"
                        }`}
                      >
                        <div className="whitespace-pre-wrap break-words">{m.body}</div>
                        <div className={`text-[10px] mt-1 flex items-center gap-1 ${mine ? "text-primary-foreground/70 justify-end" : "text-muted-foreground"}`}>
                          <span>{format(new Date(m.created_at), "MMM d, h:mm a")}</span>
                          {mine && (
                            m.read_at ? (
                              <CheckCheck className="w-3.5 h-3.5 text-sky-300" aria-label="Read" />
                            ) : m.delivered_at ? (
                              <CheckCheck className="w-3.5 h-3.5" aria-label="Delivered" />
                            ) : (
                              <Check className="w-3.5 h-3.5" aria-label="Sent" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
        <form onSubmit={send} className="p-3 border-t flex items-center gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            maxLength={2000}
            disabled={sending}
          />
          <Button type="submit" size="icon" variant="hero" disabled={sending || !text.trim()}>
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
