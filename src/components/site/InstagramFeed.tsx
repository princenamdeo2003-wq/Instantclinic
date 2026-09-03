import { useEffect, useState } from "react";
const Instagram = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const toEmbedSrc = (url: string): string | null => {
  try {
    const u = new URL(url.trim());
    // Match /p/<id>, /reel/<id>, /tv/<id>
    const m = u.pathname.match(/\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const kind = m[1] === "reels" ? "reel" : m[1];
    return `https://www.instagram.com/${kind}/${m[2]}/embed`;
  } catch {
    return null;
  }
};

const InstagramFeed = () => {
  const [profileUrl, setProfileUrl] = useState<string | null>(null);
  const [posts, setPosts] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("instagram_url, instagram_posts")
        .maybeSingle();
      if (data) {
        setProfileUrl(data.instagram_url ?? null);
        setPosts((data.instagram_posts ?? []).filter(Boolean));
      }
    })();
  }, []);

  if (!profileUrl && posts.length === 0) return null;

  const embeds = posts.map(toEmbedSrc).filter((s): s is string => !!s).slice(0, 6);

  return (
    <section id="instagram" aria-labelledby="ig-heading" className="py-16 lg:py-24 bg-background">
      <div className="container">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="flex items-center gap-2 mb-3">
            <Instagram className="w-5 h-5 text-primary" />
            <span className="text-xs uppercase tracking-widest text-primary font-semibold">Instagram</span>
          </div>
          <h2 id="ig-heading" className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mb-3">
            Latest posts &amp; reels
          </h2>
          <p className="text-muted-foreground max-w-xl">
            Health tips, doctor introductions and behind-the-scenes from Instant Clinic.
          </p>
          {profileUrl && (
            <Button asChild className="mt-6">
              <a href={profileUrl} target="_blank" rel="noopener noreferrer">
                <Instagram className="w-4 h-4" /> Follow us on Instagram
              </a>
            </Button>
          )}
        </div>

        {embeds.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {embeds.map((src) => (
              <div key={src} className="rounded-2xl overflow-hidden border border-border bg-card shadow-sm">
                <iframe
                  src={src}
                  title="Instagram post"
                  loading="lazy"
                  className="w-full"
                  style={{ height: 540, border: 0 }}
                  allow="encrypted-media"
                  scrolling="no"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default InstagramFeed;
