// Helpers for robust file uploads across devices (iOS Safari, in-app browsers, Android).
// Mobile browsers frequently report file.type as "" or "application/octet-stream",
// so we fall back to extension-based detection.

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  bmp: "image/bmp",
  svg: "image/svg+xml",
};

export const getExt = (file: File): string =>
  (file.name.split(".").pop() || "").toLowerCase();

/**
 * Return a usable MIME type. Falls back to extension lookup when the browser
 * does not provide one (common on iOS, in-app webviews, and some Android camera apps).
 */
export const resolveMime = (file: File): string => {
  const ext = getExt(file);
  // Always force application/pdf for .pdf files. iOS share sheets and
  // some in-app browsers hand off PDFs with type "" or "application/octet-stream",
  // which Supabase storage will then serve with the wrong content type and
  // break in-app preview/download.
  if (ext === "pdf") return "application/pdf";
  const t = (file.type || "").toLowerCase();
  if (t && t !== "application/octet-stream") return t;
  return EXT_TO_MIME[ext] || "application/octet-stream";
};

/**
 * Verify a file looks like a real PDF by reading the first 5 bytes ("%PDF-").
 * iOS share sheets occasionally hand off zero-byte placeholders or HTML
 * error pages from cloud providers when the original file isn't downloaded yet.
 */
export const isLikelyPdf = async (file: File): Promise<boolean> => {
  if (file.size < 5) return false;
  try {
    const head = await file.slice(0, 5).arrayBuffer();
    const bytes = new Uint8Array(head);
    // %PDF-
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
  } catch {
    return false;
  }
};

/** Minimum sane PDF size — anything smaller is almost certainly a stub. */
export const MIN_PDF_BYTES = 100;

/**
 * Validate a file by checking its resolved MIME OR its extension against the
 * allowed lists. This avoids false rejections on mobile when file.type is missing.
 */
export const isAllowed = (
  file: File,
  allowedMimes: string[],
  allowedExts: string[],
): boolean => {
  const mime = resolveMime(file);
  if (allowedMimes.includes(mime)) return true;
  const ext = getExt(file);
  return allowedExts.includes(ext);
};

export const formatBytes = (n: number | null | undefined): string => {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

/** Friendly error messages for common Supabase storage failures. */
export const friendlyUploadError = (err: unknown): string => {
  const msg = (err as { message?: string })?.message?.toLowerCase() || "";
  if (!msg) return "Upload failed. Please try again.";
  if (msg.includes("row-level security") || msg.includes("rls"))
    return "You don't have permission to upload this file. Please sign in again.";
  if (msg.includes("payload") || msg.includes("too large") || msg.includes("size"))
    return "File is too large. Please choose a smaller file.";
  if (msg.includes("network") || msg.includes("failed to fetch"))
    return "Network error. Check your connection and try again.";
  if (msg.includes("duplicate") || msg.includes("exists"))
    return "A file with this name already exists. Please rename and try again.";
  return (err as { message?: string })?.message || "Upload failed. Please try again.";
};

/**
 * Downscale + re-encode an image to JPEG in the browser.
 * Phone cameras produce 5–15 MB HEIC/JPEG files that fail size checks or
 * time out on mobile data; this normalises anything the browser can decode.
 * Returns null when the browser cannot decode the file (e.g. HEIC on Android).
 */
export const compressImage = async (
  file: File,
  maxDim = 1200,
  quality = 0.85,
): Promise<File | null> => {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob || blob.size === 0) return null;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
  } catch {
    return null;
  }
};
