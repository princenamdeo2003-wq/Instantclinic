import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Send } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { toast } from "sonner";

type Msg = {
  id: string;
  appointment_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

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
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase
        .from("appointment_messages")
        .select("*")
        .eq("appointment_id", appointmentId)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) toast.error(error.message);
      else setMessages(data ?? []);
      setLoading(false);
    })();
    let realtimeConnected = false;
    const ch = supabase
      .channel(`appt-chat-${appointmentId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "appointment_messages", filter: `appointment_id=eq.${appointmentId}` },
        (payload) => {
          setMessages((prev) =>
            prev.some((m) => m.id === (payload.new as Msg).id) ? prev : [...prev, payload.new as Msg],
          );
        },
      )
      .subscribe((status) => {
        realtimeConnected = status === "SUBSCRIBED";
      });

    // Fallback polling in case websockets are blocked or realtime is delayed
    const poll = async () => {
      if (cancelled || document.hidden) return;
      const { data, error } = await supabase
        .from("appointment_messages")
        .select("*")
        .eq("appointment_id", appointmentId)
        .order("created_at", { ascending: true });
      if (cancelled || error || !data) return;
      setMessages((prev) => {
        if (prev.length === data.length && prev.every((m, i) => m.id === data[i].id)) return prev;
        return data;
      });
    };
    const interval = window.setInterval(poll, () => realtimeConnected ? 15000 : 4000 as never);
    // setInterval doesn't support dynamic delay; use a recursive timeout instead
    window.clearInterval(interval);
    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(async () => {
        await poll();
        if (!cancelled) schedule();
      }, realtimeConnected ? 15000 : 4000);
    };
    schedule();

    const onVisible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(ch);
    };
  }, [open, appointmentId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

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
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[300px] bg-muted/30">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : messages.length === 0 ? (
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
                    <div className={`text-[10px] mt-1 ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                      {format(new Date(m.created_at), "MMM d, h:mm a")}
                    </div>
                  </div>
                </div>
              );
            })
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
