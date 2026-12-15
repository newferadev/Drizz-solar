import { useRef, useState } from "react";
import { FileUp, Loader2, Paperclip, X } from "lucide-react";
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

export function CloudinaryUpload({
  onUploaded,
  accept = "image/*,application/pdf,video/mp4,video/quicktime",
  maxFiles = 4,
  label = "Add photos or documents",
  className,
}: {
  onUploaded: (urls: string[]) => void;
  accept?: string;
  maxFiles?: number;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [urls, setUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const selected = Array.from(files).slice(0, maxFiles - urls.length);
    setUploading(true);
    try {
      const response = await http.post<{ data: Signature }>("/uploads/signature");
      const signature = response.data.data;
      const uploaded: string[] = [];
      for (const file of selected) {
        if (file.size > (signature.maxBytes ?? 20 * 1024 * 1024)) {
          throw new Error(`${file.name} is too large to upload.`);
        }
        const form = new FormData();
        form.append("file", file);
        form.append("api_key", signature.apiKey);
        form.append("timestamp", String(signature.timestamp));
        form.append("folder", signature.folder);
        form.append("signature", signature.signature);
        const response = await fetch(signature.uploadUrl, { method: "POST", body: form });
        const json = (await response.json()) as { secure_url?: string; error?: { message?: string } };
        if (!response.ok || !json.secure_url) throw new Error(json.error?.message ?? "We could not upload this file. Please try again.");
        uploaded.push(json.secure_url);
      }
      const next = [...urls, ...uploaded].slice(0, maxFiles);
      setUrls(next);
      onUploaded(next);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={cn("rounded-xl border border-dashed border-line bg-canvas p-4", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={maxFiles > 1}
        className="sr-only"
        onChange={(event) => void upload(event.target.files)}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Paperclip className="h-4 w-4" />
          <span>{urls.length} of {maxFiles} files attached</span>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || urls.length >= maxFiles}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-brand-800 transition hover:border-brand-900/30 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
          {uploading ? "Uploading…" : label}
        </button>
      </div>
      {urls.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {urls.map((url) => (
            <span key={url} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] text-muted">
              <a href={url} target="_blank" rel="noreferrer" className="max-w-[150px] truncate hover:text-brand-900">{url.split("/").pop()}</a>
              <button type="button" onClick={() => { const next = urls.filter((item) => item !== url); setUrls(next); onUploaded(next); }} aria-label="Remove file"><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      ) : null}
      {error ? <p className="mt-2 text-[10px] text-red-600">{error}</p> : null}
      <p className="mt-2 text-[9px] leading-4 text-muted/70">Files go straight to our secure file storage. Do not upload card details or bank details.</p>
    </div>
  );
}
