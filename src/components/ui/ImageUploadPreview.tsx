"use client";

import { Camera, Upload, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef } from "react";

export interface ImageUploadPreviewProps {
  id?: string;
  label: string;
  hint?: string;
  files: File[];
  multiple?: boolean;
  maxFiles?: number;
  accept?: string;
  onChange: (nextFiles: File[]) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Reusable image upload dropzone with instant thumbnail previews, file size badges,
 * and per-file remove controls. Automatically revokes object URLs on change/unmount.
 */
export function ImageUploadPreview({
  id,
  label,
  hint = "JPEG, PNG, or WebP up to 5 MB",
  files,
  multiple = false,
  maxFiles = 6,
  accept = "image/jpeg,image/png,image/webp",
  onChange,
}: ImageUploadPreviewProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const previews = useMemo(
    () =>
      files.map((file, idx) => ({
        key: `${file.name}-${file.size}-${file.lastModified}-${idx}`,
        file,
        url: typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(file)
          : "",
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        for (const p of previews) {
          if (p.url) URL.revokeObjectURL(p.url);
        }
      }
    };
  }, [previews]);

  function handleSelect(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    if (multiple) {
      const merged = [...files, ...picked].slice(0, maxFiles);
      onChange(merged);
    } else {
      onChange([picked[0]]);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleRemove(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={inputId} className="inline-flex items-center gap-1.5 caption-5 font-semibold text-fg">
        <Camera aria-hidden="true" className="size-3.5 text-accent-strong" />
        <span>{label}</span>
      </label>

      <label
        htmlFor={inputId}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleSelect(e.dataTransfer.files);
        }}
        className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border-strong bg-surface px-4 py-3 text-center transition-colors hover:border-accent-strong hover:bg-surface-muted/40"
      >
        <Upload aria-hidden="true" className="size-5 text-accent-strong" />
        <span className="body-6 font-medium text-fg">
          {multiple ? "Click to choose photos or drag & drop here" : "Click to choose image or drag & drop here"}
        </span>
        <span className="caption-5 text-fg-muted">
          {hint}
          {multiple ? ` (max ${maxFiles})` : ""}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => handleSelect(e.target.files)}
          className="sr-only"
        />
      </label>

      {previews.length > 0 && (
        <div className={`grid gap-3 ${multiple ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 max-w-xs"}`}>
          {previews.map((p, idx) => (
            <div
              key={p.key}
              className="group relative overflow-hidden rounded-xl border border-border bg-surface shadow-xs"
            >
              {p.url ? (
                /* eslint-disable-next-line @next/next/no-img-element -- local File object URL preview */
                <img
                  src={p.url}
                  alt={`Preview of ${p.file.name}`}
                  className="h-32 w-full bg-surface-muted/40 object-cover"
                />
              ) : (
                <div className="flex h-32 w-full items-center justify-center bg-surface-muted/40 caption-5 text-fg-muted">
                  Image selected
                </div>
              )}
              <button
                type="button"
                aria-label={`Remove ${p.file.name}`}
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full bg-canvas/85 text-fg shadow-sm transition-colors hover:bg-destructive hover:text-white"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
              <div className="flex items-center justify-between gap-2 border-t border-border px-2.5 py-1.5">
                <span className="truncate caption-5 font-medium text-fg">{p.file.name}</span>
                <span className="shrink-0 caption-5 tabular-nums text-fg-muted">
                  {formatFileSize(p.file.size)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
