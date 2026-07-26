import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldCheck } from "lucide-react";
import { applySeo } from "@/lib/seo";

type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<{ data: any; error: any }>;
  approveAuthorization: (id: string) => Promise<{ data: any; error: any }>;
  denyAuthorization: (id: string) => Promise<{ data: any; error: any }>;
};

const oauthApi = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

const OAuthConsent = () => {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applySeo({
      title: "Authorize app access — Instant Clinic",
      description: "Approve or deny access for an app connecting to your Instant Clinic account.",
      canonical: "https://www.instantclinic.online/.lovable/oauth/consent",
      robots: "noindex, nofollow",
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) return setError("Missing authorization_id");
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/auth?next=" + encodeURIComponent(next);
        return;
      }
      setEmail(sess.session.user.email ?? null);
      try {
        const { data, error } = await oauthApi().getAuthorizationDetails(authorizationId);
        if (!active) return;
        if (error) return setError(error.message ?? "Could not load this authorization request.");
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          window.location.href = immediate;
          return;
        }
        setDetails(data);
      } catch (e: any) {
        if (active) setError(e?.message ?? "Could not load this authorization request.");
      }
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  const decide = async (approve: boolean) => {
    setBusy(true);
    try {
      const api = oauthApi();
      const { data, error } = approve
        ? await api.approveAuthorization(authorizationId)
        : await api.denyAuthorization(authorizationId);
      if (error) {
        setBusy(false);
        return setError(error.message ?? "Could not complete this request.");
      }
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) {
        setBusy(false);
        return setError("No redirect returned by the authorization server.");
      }
      window.location.href = target;
    } catch (e: any) {
      setBusy(false);
      setError(e?.message ?? "Could not complete this request.");
    }
  };

  const clientName = details?.client?.name ?? details?.client?.client_name ?? "this app";
  const scopes: string[] = String(details?.scope ?? "").split(" ").filter(Boolean);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-sm font-medium">Instant Clinic</span>
          </div>
          <CardTitle>
            {error ? "Authorization problem" : `Connect ${clientName} to Instant Clinic`}
          </CardTitle>
          <CardDescription>
            {error
              ? error
              : `${clientName} will be able to use Instant Clinic tools as you.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!error && !details && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading request…
            </div>
          )}
          {!error && details && (
            <>
              {email && (
                <p className="text-sm text-muted-foreground">Signed in as {email}</p>
              )}
              {details?.client?.redirect_uri && (
                <p className="text-xs text-muted-foreground break-all">
                  Redirects to: {details.client.redirect_uri}
                </p>
              )}
              {scopes.length > 0 && (
                <ul className="text-sm list-disc pl-5 space-y-1">
                  {scopes.map((s) => (
                    <li key={s}>
                      {s === "email"
                        ? "Share your email address"
                        : s === "profile" || s === "openid"
                          ? "Share your basic profile"
                          : `Additional permission requested: ${s}`}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">
                This does not bypass Instant Clinic's permissions or backend policies.
              </p>
              <div className="flex gap-2 pt-2">
                <Button disabled={busy} onClick={() => decide(true)} className="flex-1">
                  {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Approve
                </Button>
                <Button
                  disabled={busy}
                  variant="outline"
                  onClick={() => decide(false)}
                  className="flex-1"
                >
                  Cancel connection
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
};

export default OAuthConsent;
