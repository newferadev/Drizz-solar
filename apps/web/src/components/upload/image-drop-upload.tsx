import { useRef, useState } from "react";
import { ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import { apiErrorMessage, http } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Signature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  uploadUrl: string;
  maxBytes: number;
}

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * One image upload field. The user can drag a file in, or pick one from the device.
 * The file goes to Cloudinary with a short-lived signature from our API.
 */
export function ImageDropUpload({
  value,
  onChange,
  label = "Product image",
  error: externalError,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  error?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Use a JPG, PNG, WebP or GIF image.");
      return;
    }
    setUploading(true);
    try {
      const response = await http.post<{ data: Signature }>("/uploads/signature");
      const signature = response.data.data;
      if (file.size > (signature.maxBytes ?? 8 * 1024 * 1024)) {
        throw new Error("This image is too large. Use an image under 8 MB.");
      }
      const form = new FormData();
      form.append("file", file);
      form.append("api_key", signature.apiKey);
      form.append("timestamp", String(signature.timestamp));
      form.append("folder", signature.folder);
      form.append("signature", signature.signature);
      const uploaded = await fetch(signature.uploadUrl, { method: "POST", body: form });
      const json = (await uploaded.json()) as { secure_url?: string; error?: { message?: string } };
      if (!uploaded.ok || !json.secure_url) {
        throw new Error(json.error?.message ?? "We could not upload this image. Please try again.");
      }
      onChange(json.secure_url);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const shownError = error ?? externalError;

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold text-ink">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="sr-only"
        onChange={(event) => void upload(event.target.files?.[0])}
      />

      {value ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-canvas p-3">
          <img src={value} alt="Product image preview" className="h-20 w-20 shrink-0 rounded-lg border border-line bg-white object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-ink">Image added</p>
            <p className="mt-0.5 break-all text-[9px] leading-4 text-muted">{value.split("/").pop()}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-bold text-brand-800 transition hover:border-brand-900/30 disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <UploadCloud className="h-3 w-3" />}
                {uploading ? "Uploading…" : "Change image"}
              </button>
              <button
                type="button"
                onClick={() => { onChange(""); setError(null); }}
                disabled={uploading}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-bold text-muted transition hover:text-red-600 disabled:opacity-50"
              >
                <X className="h-3 w-3" /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void upload(event.dataTransfer.files?.[0]);
          }}
          disabled={uploading}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition",
            dragging ? "border-brand-600 bg-brand-50" : "border-line bg-canvas hover:border-brand-600/40 hover:bg-brand-50/40",
            uploading && "opacity-70",
          )}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-700 ring-1 ring-line">
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : dragging ? <ImagePlus className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}
          </span>
          <span className="text-[11px] font-bold text-ink">
            {uploading ? "Uploading your image…" : dragging ? "Drop the image to upload" : "Drag an image here, or click to choose from your device"}
          </span>
          <span className="text-[9px] text-muted">JPG, PNG, WebP or GIF · up to 8 MB</span>
        </button>
      )}

      {shownError ? <p className="mt-2 text-[10px] text-red-600">{shownError}</p> : null}
    </div>
  );
}
