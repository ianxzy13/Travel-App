"use client";

/* eslint-disable @next/next/no-img-element -- temporary private links and local previews */
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { REMINDER_BUCKET } from "@/lib/reminder/link";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const BUCKET = "wedding-files";
type Folder = "website" | "rsvp" | "reminder";
const MAX_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Uploads a picture to <wedding>/<folder>/… and returns its path plus a
 * local preview link. Pictures only become visible to guests once the site
 * is published.
 */
export async function uploadSiteImage(
  weddingId: string,
  file: File,
  errors: { wrongType: string; tooBig: string; failed: string },
  folder: Folder = "website",
) {
  if (!IMAGE_TYPES.includes(file.type)) {
    toast.error(errors.wrongType);
    return null;
  }
  if (file.size > MAX_BYTES) {
    toast.error(errors.tooBig);
    return null;
  }
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-60);
  const path = `${weddingId}/${folder}/${crypto.randomUUID()}-${safeName}`;
  const { error } = await createClient()
    .storage.from(folder === "reminder" ? REMINDER_BUCKET : BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    console.error(error);
    toast.error(errors.failed);
    return null;
  }
  return { path, url: URL.createObjectURL(file) };
}

/** The upload error texts in the person's language. */
export function useImageErrors() {
  const t = useTranslations("websiteEditor.image");
  return { wrongType: t("wrongType"), tooBig: t("tooBig"), failed: t("failed") };
}

/** One picture: shows it, and lets you upload, replace or remove it. */
export function ImageSlot({
  weddingId,
  path,
  url,
  label,
  onChange,
  aspect = "aspect-[3/2]",
  disabled,
  folder = "website",
}: {
  weddingId: string;
  path: string | null;
  url: string | null;
  label: string;
  onChange: (next: { path: string; url: string } | null) => void;
  aspect?: string;
  disabled?: boolean;
  /** storage folder: website pictures, the RSVP page cover photo or the reminder picture */
  folder?: Folder;
}) {
  const t = useTranslations("websiteEditor.image");
  const errors = useImageErrors();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(file: File) {
    setBusy(true);
    const r = await uploadSiteImage(weddingId, file, errors, folder);
    setBusy(false);
    if (r) onChange(r);
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void pick(f);
        }}
      />
      <div className={cn("bg-muted relative overflow-hidden rounded-lg border", aspect)}>
        {path && url ? (
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
            className="text-muted-foreground hover:bg-accent focus-visible:ring-ring absolute inset-0 flex flex-col items-center justify-center gap-1 text-sm focus-visible:ring-2 focus-visible:outline-none"
          >
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-5" aria-hidden />
            )}
            {busy ? t("uploading") : label}
          </button>
        )}
      </div>
      {path && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}{" "}
            {t("replace")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || busy}
            onClick={() => onChange(null)}
          >
            <Trash2 aria-hidden /> {t("remove")}
          </Button>
        </div>
      )}
    </div>
  );
}
