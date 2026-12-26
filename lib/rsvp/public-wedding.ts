import "server-only";
import { cache } from "react";
import { getLocale } from "next-intl/server";
import type { Accent, Translations } from "@/lib/database.types";
import { localized } from "@/lib/i18n/content";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type PublicWedding = {
  slug: string;
  partner_a_name: string;
  partner_b_name: string;
  wedding_date: string | null;
  location: string | null;
  accent: Accent;
  languages: string[];
  translations: Translations;
};

/** A wedding by its address, for the public pages that belong to no household. */
export const loadPublicWedding = cache(async (slug: string) => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const [{ data }, locale] = await Promise.all([
    supabase.rpc("get_wedding_public", { p_slug: slug }),
    getLocale(),
  ]);
  const w = data as PublicWedding | null;
  return w ? localized(w, locale, ["location"]) : null;
});
