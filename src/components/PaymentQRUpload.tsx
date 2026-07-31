import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, Trash2, QrCode } from "lucide-react";
import { toast } from "sonner";
import { resolveMime, getExt, isAllowed, friendlyUploadError } from "@/lib/uploads";

type Props = {
  userId: string;
  doctorId?: string | null;
  qrUrl: string | null;
  onChange: (url: string | null) => void;
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_EXT = ["jpg", "jpeg", "png", "webp"];
const BUCKET = "doctor-payment-qr";

const toPath = (value: string) => {
  const marker = `/${BUCKET}/`;
  const idx = value.indexOf(marker);
  const raw = idx >= 0 ? value.slice(idx + marker.length) : value;
  return raw.split("?")[0];
};

export const PaymentQRUpload = ({ userId, doctorId, qrUrl, onChange }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // The bucket is private: render the QR through a short-lived signed URL.
  useEffect(() => {
    let active = true;
    if (!qrUrl) {
      setPreviewUrl(null);
      return;
    }
    supabase.storage
      .from(BUCKET)
      .createSignedUrl(toPath(qrUrl), 60 * 10)
      .then(({ data }) => {
        if (active) setPreviewUrl(data?.signedUrl ?? null);
      });
    return () => {
      active = false;
    };
  }, [qrUrl]);

  const handleFile = async (file: File) => {
    if (!isAllowed(file, ACCEPTED, ACCEPTED_EXT)) {
      return toast.error("Please upload a JPG, PNG, or WebP image");
    }
    if (file.size === 0) {
      return toast.error("This file appears to be empty. Please choose another.");
    }
    if (file.size > MAX_BYTES) {
      return toast.error("Image must be under 5 MB");
    }
    setBusy(true);
    try {
      const ext = getExt(file) || "png";
      const mime = resolveMime(file);
      const path = `${userId}/payment-qr-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "3600", upsert: true, contentType: mime });
      if (upErr) throw upErr;

      const url = path;

      if (doctorId) {
        const { error: dbErr } = await supabase
          .from("doctor_payment_methods")
          .upsert({ doctor_id: doctorId, payment_qr_url: url }, { onConflict: "doctor_id" });
        if (dbErr) throw dbErr;
      }

      onChange(url);
      toast.success("QR code updated");
    } catch (e: any) {
      toast.error(friendlyUploadError(e));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    if (!qrUrl) return;
    setBusy(true);
    try {
      await supabase.storage.from(BUCKET).remove([toPath(qrUrl)]);
      if (doctorId) {
        await supabase
          .from("doctor_payment_methods")
          .upsert({ doctor_id: doctorId, payment_qr_url: null }, { onConflict: "doctor_id" });
      }
      onChange(null);
      toast.success("QR code removed");
    } catch (e: any) {
      toast.error(e.message || "Remove failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <div className="w-24 h-24 rounded-2xl border-2 border-border bg-muted/40 grid place-items-center overflow-hidden shrink-0">
        {previewUrl ? (
          <img src={previewUrl} alt="Payment QR code" className="w-full h-full object-contain" />
        ) : (
          <QrCode className="w-8 h-8 text-muted-foreground" />
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.currentTarget.value = "";
            }}
          />
          <Button
            type="button"
            variant="soft"
            size="sm"
            disabled={busy || !doctorId}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {qrUrl ? "Change QR code" : "Upload QR code"}
          </Button>
          {qrUrl && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={remove}>
              <Trash2 className="w-4 h-4" /> Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">UPI / GPay / PhonePe QR · JPG, PNG or WebP · max 5 MB</p>
        {!doctorId && (
          <p className="text-xs text-muted-foreground italic">
            Save your profile first, then upload your QR code.
          </p>
        )}
      </div>
    </div>
  );
};
