import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ReminderLetter } from "@/components/reminders/reminder-letter";
import { RsvpFrame } from "@/components/rsvp/rsvp-frame";
import { reminderImageUrl } from "@/lib/reminder/link";
import { fetchReminder, reminderTexts } from "@/lib/reminder/load";
import { rsvpPageLink } from "@/lib/rsvp/link";
import { loadPublicWedding } from "@/lib/rsvp/public-wedding";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [w, t] = await Promise.all([
    loadPublicWedding((await params).slug),
    getTranslations("email"),
  ]);
  const couple = w ? `${w.partner_a_name} & ${w.partner_b_name}` : null;
  return {
    title: { absolute: couple ? `${t("eyebrowReminder")} · ${couple}` : t("eyebrowReminder") },
    description: couple ? t("previewReminder", { couple }) : undefined,
    robots: { index: false },
  };
}

/** /rsvp/ian-and-maria/reminder: the reminder for a group chat, in the reader's language. */
export default async function GroupReminderPage({ params }: Props) {
  const { slug } = await params;
  const [w, t, te, locale] = await Promise.all([
    loadPublicWedding(slug),
    getTranslations("rsvp"),
    getTranslations("email"),
    getLocale(),
  ]);
  if (!w) notFound();
  const couple = `${w.partner_a_name} & ${w.partner_b_name}`;
  const reminder = await fetchReminder({ slug: w.slug });
  const texts = await reminderTexts(reminder, w.languages[0] ?? "en", locale);

  return (
    <RsvpFrame
      cover={reminderImageUrl(reminder?.image_path)}
      accent={w.accent}
      couple={couple}
      date={w.wedding_date}
      location={w.location}
      languages={w.languages}
    >
      <ReminderLetter
        title={texts.title ?? te("eyebrowReminder")}
        // some readers have replied already, so not "we haven't received your RSVP"
        message={texts.message ?? t("invite")}
        button={te("button")}
        href={rsvpPageLink("", { slug: w.slug, website: !!reminder?.website })}
        closing={texts.closing ?? te("love")}
        couple={couple}
      />
    </RsvpFrame>
  );
}
