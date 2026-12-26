"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";

/** Opens the phone's share sheet; without one (or when it is closed) does `fallback`. */
export async function shareLink(data: { text?: string; url: string }, fallback: () => void) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share(data);
      return;
    } catch {
      // user cancelled or API unavailable — fall through to copy
    }
  }
  fallback();
}

export function useCopy() {
  const t = useTranslations("rsvpAdmin");
  return async (text: string, done = t("linkCopied")) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error(t("copyFailed"));
    }
  };
}
