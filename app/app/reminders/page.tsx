import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RemindersPage } from "@/components/reminders/reminders-page";
import { isLocale } from "@/i18n/locales";
import { youForm } from "@/i18n/you";
import { guestTranslations } from "@/lib/i18n/guest-translations";
import { reminderImageUrl, reminderLink, reminderPageLink } from "@/lib/reminder/link";
import { loadRsvpDashboard } from "@/lib/rsvp/load";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { canEdit, coupleName, requireWedding } from "@/lib/wedding";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("rsvpAdmin.reminders"))("title") };
}

export default async function Page() {
  const { wedding, role } = await requireWedding();
  const sb = await createClient();
  const [data, saved, siteUrl] = await Promise.all([
    loadRsvpDashboard(sb, wedding),
    sb.from("wedding_reminders").select("*").eq("wedding_id", wedding.id).maybeSingle(),
    getSiteUrl(),
  ]);
  if (saved.error) console.error("[reminders]", saved.error);
  const main = isLocale(wedding.languages?.[0]) ? wedding.languages[0] : "en";
  const couple = coupleName(wedding);

  // the text to paste, in each household's own language ("you" for one, two or more)
  const texts = new Map<string, ReturnType<typeof guestTranslations>>();
  const emailTexts = (locale: string, people: number) => {
    const key = `${locale} ${youForm(people)}`;
    if (!texts.has(key)) texts.set(key, guestTranslations(locale, "email", people));
    return texts.get(key)!;
  };
  const households = await Promise.all(
    data.households
      .filter((h) => h.reply.status === "waiting" || h.reply.status === "partial")
      .map(async (h) => {
        const link = reminderLink(siteUrl, h.code);
        const t = await emailTexts(h.language || main, h.guests.length);
        return {
          id: h.id,
          name: h.name,
          guests: h.guests.map((g) => g.name),
          partial: h.reply.status === "partial",
          language: h.language,
          link,
          message: t("smsReminder", { sender: couple, link }),
        };
      }),
  );
  const standard = await emailTexts(main, 3);

  return (
    <RemindersPage
      key={wedding.id}
      households={households}
      anyInvited={data.households.some((h) => h.reply.status !== "not_invited")}
      pageLink={reminderPageLink(siteUrl, wedding.slug)}
      languages={wedding.languages?.length ? wedding.languages : [main]}
      canEdit={canEdit(role)}
      needsDatabase={!!saved.error}
      reminder={{
        weddingId: wedding.id,
        imageUrl: reminderImageUrl(saved.data?.image_path),
        translations: saved.data?.translations ?? {},
        values: {
          imagePath: saved.data?.image_path ?? "",
          title: saved.data?.title ?? "",
          message: saved.data?.message ?? "",
          closing: saved.data?.closing ?? "",
        },
        standard: {
          title: standard("eyebrowReminder"),
          message: standard("bodyReminder"),
          closing: standard("love"),
        },
      }}
    />
  );
}
