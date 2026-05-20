import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

const SiteSettingsCard = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileUrl, setProfileUrl] = useState("");
  const [postsText, setPostsText] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("site_settings")
      .select("instagram_url, instagram_posts")
      .maybeSingle();
    if (error) toast.error(error.message);
    setProfileUrl(data?.instagram_url ?? "");
    setPostsText((data?.instagram_posts ?? []).join("\n"));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    const posts = postsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const { error } = await supabase
      .from("site_settings")
      .update({
        instagram_url: profileUrl.trim() || null,
        instagram_posts: posts,
      })
      .eq("id", true);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Site settings saved");
  };

  const clearAll = () => {
    setProfileUrl("");
    setPostsText("");
  };

  return (
    <Card className="p-5 space-y-5">
      <div>
        <h3 className="font-semibold">Instagram</h3>
        <p className="text-sm text-muted-foreground">
          Link your Instagram profile and feature posts or reels on the homepage.
        </p>
      </div>

      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="ig-profile">Instagram profile URL</Label>
            <Input
              id="ig-profile"
              type="url"
              placeholder="https://www.instagram.com/your_handle"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Shown as a "Follow us" button on the homepage.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ig-posts">Featured posts &amp; reels (one URL per line)</Label>
            <Textarea
              id="ig-posts"
              rows={6}
              placeholder={"https://www.instagram.com/p/SHORTCODE/\nhttps://www.instagram.com/reel/SHORTCODE/"}
              value={postsText}
              onChange={(e) => setPostsText(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Paste full post or reel links. Up to 6 are shown, embedded directly on the homepage.
            </p>
          </div>

          <div className="flex gap-2">
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </Button>
            <Button variant="outline" onClick={clearAll} disabled={saving}>
              <Trash2 className="w-4 h-4" /> Clear
            </Button>
          </div>
        </>
      )}
    </Card>
  );
};

export default SiteSettingsCard;
