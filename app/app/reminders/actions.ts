"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { fail, invalid, noPermission } from "@/lib/errors";
import { pruneTranslation } from "@/lib/i18n/content";
import type { Translations } from "@/lib/database.types";
import { REMINDER_BUCKET } from "@/lib/reminder/link";
import { createClient } from "@/lib/supabase/server";
import { localeSchema, translationsSchema } from "@/lib/validation/languages";
import { REMINDER_TEXT_FIELDS, reminderSchema } from "@/lib/validation/reminder";
import { canEdit, requireWedding } from "@/lib/wedding";

async function editor() {
  const { wedding, role } = await requireWedding();
  if (!canEdit(role)) return null;
  return { weddingId: wedding.id, supabase: await createClient() };
}

/** The couple's reminder: picture, title, message and closing words. */
export async function saveReminder(input: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const v = parsed.data;
  const image = v.imagePath || null;
  // only a picture uploaded into this wedding's reminder folder
  if (image && !image.startsWith(`${ctx.weddingId}/reminder/`)) return noPermission();

  const { data: before } = await ctx.supabase
    .from("wedding_reminders")
    .select("image_path")
    .eq("wedding_id", ctx.weddingId)
    .maybeSingle();
  const { error } = await ctx.supabase.from("wedding_reminders").upsert({
    wedding_id: ctx.weddingId,
    image_path: image,
    title: v.title || null,
    message: v.message || null,
    closing: v.closing || null,
  });
  if (error) return fail("saveReminder", error);
  const old = before?.image_path;
  if (old && old !== image) await ctx.supabase.storage.from(REMINDER_BUCKET).remove([old]);
  revalidatePath("/app/reminders");
  return { ok: true };
}

export async function saveReminderTranslations(input: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = translationsSchema(REMINDER_TEXT_FIELDS, 4000).safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const translations = Object.fromEntries(
    Object.entries(parsed.data)
      .map(([lang, texts]) => [lang, pruneTranslation(texts)] as const)
      .filter(([, texts]) => Object.keys(texts).length),
  ) as Translations;
  const { error } = await ctx.supabase
    .from("wedding_reminders")
    .upsert({ wedding_id: ctx.weddingId, translations });
  if (error) return fail("saveReminderTranslations", error);
  revalidatePath("/app/reminders");
  return { ok: true };
}

/** The language of one household: the same setting their invitation, RSVP page and emails use. */
export async function setHouseholdLanguage(id: unknown, language: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const household = z.uuid().safeParse(id);
  const lang = z.union([z.literal(""), localeSchema]).safeParse(language);
  if (!household.success || !lang.success) return noPermission();
  const { error } = await ctx.supabase
    .from("households")
    .update({ preferred_language: lang.data || null })
    .eq("id", household.data)
    .eq("wedding_id", ctx.weddingId);
  if (error) return fail("setHouseholdLanguage", error);
  revalidatePath("/app", "layout");
  return { ok: true };
}
