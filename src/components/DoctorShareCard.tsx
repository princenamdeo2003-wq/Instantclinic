import { drName } from "@/lib/doctorName";
import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Copy, Download, Printer, Share2, QrCode, Check } from "lucide-react";
import { toast } from "sonner";

interface Props {
  doctorId: string;
  doctorName: string;
  specialty?: string | null;
}

export const DoctorShareCard = ({ doctorId, doctorName, specialty }: Props) => {
  const url = `${window.location.origin}/d/${doctorId}`;
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `dr-${doctorName.replace(/\s+/g, "-").toLowerCase()}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${drName(doctorName)} — InstantClinic`,
          text: `Book a video consultation with ${drName(doctorName)}${specialty ? `, ${specialty}` : ""}.`,
          url,
        });
      } catch {
        /* user cancelled */
      }
    } else {
      copyLink();
    }
  };

  const printPoster = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    const dataUrl = canvas?.toDataURL("image/png") ?? "";
    const w = window.open("", "_blank", "width=720,height=900");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>${drName(doctorName)} — QR Poster</title>
      <style>
        @page { size: A4; margin: 18mm; }
        body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto; color: #0f172a; text-align: center; margin: 0; padding: 24px; }
        .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
        h1 { font-size: 36px; margin: 14px 0 4px; font-weight: 700; }
        .specialty { color: #6366f1; font-weight: 500; margin-bottom: 28px; }
        img { width: 280px; height: 280px; border: 12px solid #fff; box-shadow: 0 10px 40px rgba(0,0,0,0.08); border-radius: 16px; }
        .url { margin-top: 18px; font-size: 13px; color: #64748b; word-break: break-all; }
        .cta { margin-top: 28px; font-size: 18px; font-weight: 600; }
        .foot { margin-top: 36px; font-size: 12px; color: #94a3b8; }
      </style></head><body>
      <div class="badge">InstantClinic</div>
      <h1>${drName(doctorName)}</h1>
      ${specialty ? `<div class="specialty">${specialty}</div>` : ""}
      <img src="${dataUrl}" alt="QR" />
      <div class="cta">📱 Scan to book a video consultation</div>
      <div class="url">${url}</div>
      <div class="foot">Powered by InstantClinic · Doctor booking platform</div>
      <script>window.onload=()=>{setTimeout(()=>window.print(),300);}</script>
      </body></html>`);
    w.document.close();
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-1">
        <QrCode className="w-4 h-4 text-primary" />
        <div className="text-sm font-semibold">Share your profile</div>
      </div>
      <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
        Patients can scan this QR to view your profile and book directly. Print it for your clinic or share the link.
      </p>

      <div className="flex justify-center p-4 bg-muted/40 rounded-2xl mb-4" ref={qrRef}>
        <QRCodeCanvas
          value={url}
          size={160}
          level="H"
          includeMargin
          bgColor="#ffffff"
          fgColor="#0f172a"
        />
      </div>

      <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-muted/40 text-xs">
        <span className="truncate flex-1 text-muted-foreground">{url}</span>
        <button onClick={copyLink} className="p-1 hover:bg-background rounded" aria-label="Copy link">
          {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="soft" onClick={shareNative}>
          <Share2 className="w-4 h-4" /> Share
        </Button>
        <Button size="sm" variant="soft" onClick={downloadQR}>
          <Download className="w-4 h-4" /> QR PNG
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm" variant="soft" className="col-span-1">
              <QrCode className="w-4 h-4" /> Enlarge
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>{drName(doctorName)}</DialogTitle>
            </DialogHeader>
            <div className="flex justify-center p-4">
              <QRCodeCanvas value={url} size={280} level="H" includeMargin />
            </div>
            <p className="text-center text-xs text-muted-foreground">{url}</p>
          </DialogContent>
        </Dialog>
        <Button size="sm" variant="hero" onClick={printPoster}>
          <Printer className="w-4 h-4" /> Print poster
        </Button>
      </div>
    </Card>
  );
};
