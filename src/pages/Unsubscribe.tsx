import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, MailX } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

type State = "loading" | "valid" | "already" | "invalid" | "submitting" | "done" | "error";

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    if (!token) { setState("invalid"); return; }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON_KEY } }
        );
        const json = await res.json();
        if (json.valid) setState("valid");
        else if (json.reason === "already_unsubscribed") setState("already");
        else setState("invalid");
      } catch {
        setState("error");
      }
    })();
  }, [token]);

  const confirm = async () => {
    setState("submitting");
    const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
    if (error) return setState("error");
    if (data?.success) setState("done");
    else if (data?.reason === "already_unsubscribed") setState("already");
    else setState("error");
  };

  return (
    <main className="min-h-screen grid place-items-center bg-background p-6">
      <Card className="max-w-md w-full p-8 text-center">
        <MailX className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
        <h1 className="font-display text-2xl font-semibold mb-2">Unsubscribe</h1>
        {state === "loading" && <div className="py-6"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>}
        {state === "valid" && (
          <>
            <p className="text-muted-foreground mb-6">Stop receiving non-essential emails from InstantClinic?</p>
            <Button onClick={confirm} size="lg" className="w-full">Confirm unsubscribe</Button>
          </>
        )}
        {state === "submitting" && <div className="py-6"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>}
        {state === "done" && (
          <div className="text-emerald-600">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
            <p>You've been unsubscribed.</p>
          </div>
        )}
        {state === "already" && (
          <div className="text-muted-foreground">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
            <p>This address is already unsubscribed.</p>
          </div>
        )}
        {(state === "invalid" || state === "error") && (
          <div className="text-destructive">
            <XCircle className="w-8 h-8 mx-auto mb-2" />
            <p>{state === "invalid" ? "This unsubscribe link is invalid or expired." : "Something went wrong. Please try again."}</p>
          </div>
        )}
      </Card>
    </main>
  );
}
