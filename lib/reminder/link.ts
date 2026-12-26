import { SUPABASE_URL } from "@/lib/supabase/env";

/** Public storage bucket: the reminder picture is meant for guests anyway. */
export const REMINDER_BUCKET = "std-media";

/** One household's own reminder page. It opens in the household's language. */
export const reminderLink = (siteUrl: string, code: string) => `${siteUrl}/r/${code}/reminder`;

/** The reminder page for a group chat; guests then find their invitation by name. */
export const reminderPageLink = (siteUrl: string, slug: string) =>
  `${siteUrl}/rsvp/${slug}/reminder`;

export const reminderImageUrl = (path: string | null | undefined) =>
  path ? `${SUPABASE_URL}/storage/v1/object/public/${REMINDER_BUCKET}/${path}` : null;
