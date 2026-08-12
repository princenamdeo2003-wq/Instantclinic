import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Upload, Trash2, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { resolveMime, getExt, isAllowed, friendlyUploadError, compressImage } from "@/lib/uploads";

type Props = {
  userId: string;
  doctorId?: string | null;
  photoUrl: string | null;
  onChange: (url: string | null) => void;
};

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB before compression
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const ACCEPTED_EXT = ["jpg", "jpeg", "png", "webp", "heic", "heif"];

export const DoctorPhotoUpload = ({ userId, doctorId, photoUrl, onChange }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (original: File) => {
    if (!isAllowed(original, ACCEPTED, ACCEPTED_EXT)) {
      return toast.error("Please upload a JPG, PNG, HEIC or WebP image");
    }
    if (original.size === 0) {
      return toast.error("This file appears to be empty. Please choose another.");
    }
    if (original.size > MAX_BYTES) {
      return toast.error("Image must be under 25 MB");
    }
    setBusy(true);
    try {
      // Phone photos are large (and often HEIC) — normalise to a small JPEG.
      const compressed = await compressImage(original);
      const file = compressed ?? original;
      if (!compressed && original.size > 5 * 1024 * 1024) {
        throw new Error("This image couldn't be processed. Please try a JPG or PNG under 5 MB.");
      }

      const ext = compressed ? "jpg" : getExt(file) || "jpg";
      const mime = compressed ? "image/jpeg" : resolveMime(file);
      const path = `${userId}/profile-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("doctor-photos")
        .upload(path, file, { cacheControl: "3600", upsert: true, contentType: mime });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("doctor-photos").getPublicUrl(path);
      const url = pub.publicUrl;

      if (doctorId) {
        const { error: dbErr } = await supabase
          .from("doctors")
          .update({ photo_url: url })
          .eq("id", doctorId);
        if (dbErr) throw dbErr;
      }

      onChange(url);
      toast.success("Photo updated");
    } catch (e: any) {
      toast.error(friendlyUploadError(e));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    if (!photoUrl) return;
    setBusy(true);
    try {
      // Extract path after "/doctor-photos/"
      const marker = "/doctor-photos/";
      const idx = photoUrl.indexOf(marker);
      if (idx >= 0) {
        const path = photoUrl.slice(idx + marker.length);
        await supabase.storage.from("doctor-photos").remove([path]);
      }
      if (doctorId) {
        await supabase.from("doctors").update({ photo_url: null }).eq("id", doctorId);
      }
      onChange(null);
      toast.success("Photo removed");
    } catch (e: any) {
      toast.error(e.message || "Remove failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <Avatar className="w-24 h-24 ring-2 ring-border shadow-soft">
        {photoUrl && <AvatarImage src={photoUrl} alt="Doctor photo" className="object-cover" />}
        <AvatarFallback className="bg-gradient-hero text-primary-foreground">
          <Stethoscope className="w-8 h-8" />
        </AvatarFallback>
      </Avatar>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.heic,.heif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          <Button
            type="button"
            variant="soft"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {photoUrl ? "Change photo" : "Upload photo"}
          </Button>
          {photoUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={remove}
            >
              <Trash2 className="w-4 h-4" /> Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG, HEIC or WebP · resized automatically</p>
        {!doctorId && (
          <p className="text-xs text-muted-foreground italic">
            Save your profile first, then upload a photo.
          </p>
        )}
      </div>
    </div>
  );
};
