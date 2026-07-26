import { useEffect, useState } from "react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Copy, Check, Bot, RefreshCw } from "lucide-react";
import { applySeo } from "@/lib/seo";
import { SITE_URL } from "@/lib/seoHelpers";

const MCP_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/mcp`;

const connectSteps: { client: string; steps: string[] }[] = [
  {
    client: "ChatGPT",
    steps: [
      "Open chatgpt.com/#settings/Connectors/Advanced and turn on Developer mode (read the risk notice shown there).",
      "In the chat composer, open the “+” menu and turn on Developer mode.",
      "Click “Add sources”, then “Connect more”.",
      "Give the connector a name and paste the server address above.",
      "Start a chat and ask ChatGPT to use Instant Clinic.",
    ],
  },
  {
    client: "Claude",
    steps: [
      "Open claude.ai/customize/connectors?modal=add-custom-connector.",
      "Give the connector a name and paste the server address above.",
      "Enable the connector from the chat composer.",
      "Ask Claude to use Instant Clinic.",
    ],
  },
];

const refreshSteps: { client: string; steps: string[] }[] = [
  {
    client: "ChatGPT",
    steps: [
      "Open ChatGPT’s app preferences and pick Instant Clinic under “Enabled apps”.",
      "Next to “Information”, click “Refresh”.",
      "If the address changed, paste the latest one from above.",
      "Start a new chat and ask ChatGPT to use Instant Clinic.",
    ],
  },
  {
    client: "Claude",
    steps: [
      "Open the Connectors page and select the Instant Clinic connector.",
      "Refresh or update the connector.",
      "If the address changed, paste the latest one from above.",
      "Ask Claude to use Instant Clinic.",
    ],
  },
];

const Connect = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    applySeo({
      title: "Connect an AI Assistant | Instant Clinic",
      description:
        "Connect ChatGPT or Claude to Instant Clinic so your AI assistant can look up doctors, specialties and appointments for you.",
      canonical: `${SITE_URL}/connect`,
    });
  }, []);

  const copy = async () => {
    await navigator.clipboard.writeText(MCP_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="container mx-auto px-4 py-12 md:py-16 max-w-3xl">
          <div className="flex items-center gap-2 text-primary mb-3">
            <Bot className="w-5 h-5" />
            <span className="text-sm font-medium">Agent integrations</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Connect an AI assistant to Instant Clinic
          </h1>
          <p className="mt-3 text-muted-foreground">
            Add Instant Clinic to ChatGPT or Claude and your assistant can help you find verified
            doctors, browse specialties and check appointment details — right inside your chat.
          </p>

          <Card className="mt-8 p-5">
            <p className="text-sm font-medium mb-2">Server address</p>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <code className="flex-1 rounded-md bg-muted px-3 py-2 text-xs md:text-sm break-all">
                {MCP_URL}
              </code>
              <Button onClick={copy} variant="outline" className="shrink-0">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              You’ll be asked to sign in to your Instant Clinic account the first time you connect.
            </p>
          </Card>

          <h2 className="mt-12 text-2xl font-semibold">How to connect</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {connectSteps.map((c) => (
              <Card key={c.client} className="p-5">
                <h3 className="font-semibold mb-3">{c.client}</h3>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
                  {c.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>

          <h2 className="mt-12 text-2xl font-semibold flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" />
            Refresh after we update the app
          </h2>
          <p className="mt-2 text-muted-foreground text-sm">
            Your assistant remembers what Instant Clinic could do when you first connected. If
            something new is missing, refresh the connection.
          </p>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {refreshSteps.map((c) => (
              <Card key={c.client} className="p-5">
                <h3 className="font-semibold mb-3">{c.client}</h3>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
                  {c.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Connect;
