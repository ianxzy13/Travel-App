import "server-only";
import type { Translations } from "@/lib/database.types";
import type { YouForm } from "@/i18n/you";
import { autoTranslate } from "@/lib/i18n/auto-translate";
import { createClient } from "@/lib/supabase/server";
import { REMINDER_TEXT_FIELDS } from "@/lib/validation/reminder";

/** What get_reminder() returns: the couple's own texts, null where they use the standard ones. */
export type Reminder = {
  image_path: string | null;
  title: string | null;
  message: string | null;
  closing: string | null;
  translations: Translations;
  /** replies go to the couple's website (live, no password) */
  website: boolean;
};

/** The couple's reminder; null (standard texts) if there is none or the table isn't there yet. */
export async function fetchReminder(by: { code: string } | { slug: string }) {
  const { data, error } = await (
    await createClient()
  ).rpc("get_reminder", "code" in by ? { p_code: by.code } : { p_slug: by.slug });
  if (error) console.error("[get_reminder]", error);
  return (data as Reminder | null) ?? null;
}

type Texts = Record<(typeof REMINDER_TEXT_FIELDS)[number], string | null>;

/**
 * The couple's texts in `locale`: their saved translation, else a machine
 * translation. Null = use the standard text.
 */
export async function reminderTexts(
  reminder: Reminder | null,
  mainLanguage: string,
  locale: string,
  you: YouForm = "other",
): Promise<Texts> {
  const out: Texts = { title: null, message: null, closing: null };
  await Promise.all(
    REMINDER_TEXT_FIELDS.map(async (field) => {
      const original = reminder?.[field]?.trim();
      if (!original) return;
      const own = reminder?.translations?.[locale]?.[field];
      if (typeof own === "string" && own.trim()) out[field] = own.trim();
      else {
        const auto = await autoTranslate(original, mainLanguage, locale, { byCouple: true, you });
        // no translator answered: rather the standard text than a language the guest can't read
        out[field] = auto?.trim() || (locale === mainLanguage ? original : null);
      }
    }),
  );
  return out;
}
