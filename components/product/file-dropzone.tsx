"use client";

import { ImageUp, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Image upload: styling.md §9.2. JPG/PNG/WebP, max 5 MB. `what` names the image in the labels. */
export function FileDropzone({
  id,
  accept = "image/jpeg,image/png,image/webp",
  maxMb = 5,
  invalid,
  onFileChange,
  what = "screenshot",
}: {
  id: string;
  accept?: string;
  maxMb?: number;
  invalid?: boolean;
  onFileChange?: (file: File | null) => void;
  what?: "screenshot" | "image";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; size: number; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (f?: File) => {
    if (!f) return;
    if (!accept.split(",").includes(f.type)) { onFileChange?.(null); setFile(null); return setError("Use a JPG, PNG or WebP image."); }
    if (f.size > maxMb * 1024 * 1024) { onFileChange?.(null); setFile(null); return setError(`That image is over ${maxMb} MB. Try a smaller one.`); }
    setError(null);
    onFileChange?.(f);
    setFile({ name: f.name, size: f.size, url: URL.createObjectURL(f) });
  };

  // A file chosen before React was running fired no change event, so collect it now.
  const pickRef = useRef(pick);
  useEffect(() => pickRef.current(input.current?.files?.[0]), []);

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        aria-invalid={invalid || !!error || undefined}
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {file ? (
        <div className="flex items-center gap-4 rounded-md border border-input bg-card p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={file.url} alt={`Your ${what}`} className="size-16 rounded-sm border object-cover" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-body-sm font-semibold">{file.name}</p>
            <p className="tabular text-caption text-muted-foreground">{file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1024 / 1024).toFixed(1)} MB`}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => input.current?.click()}>
            <RefreshCw /> Replace
          </Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-card px-4 text-center transition-colors",
            dragging ? "border-ring bg-secondary" : "border-input hover:bg-muted",
            (invalid || error) && "border-danger",
          )}
        >
          <ImageUp className="size-6 text-muted-foreground" aria-hidden />
          <span className="text-body-sm font-semibold">
            <span className="text-info">Choose {what === "image" ? "an image" : "a screenshot"}</span> or drag it here
          </span>
          <span className="text-caption text-muted-foreground">JPG, PNG or WebP · up to {maxMb} MB</span>
        </label>
      )}
      {error && <p className="text-caption text-danger">{error}</p>}
    </div>
  );
}
