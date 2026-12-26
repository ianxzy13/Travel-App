import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ReminderLetter } from "@/components/reminders/reminder-letter";
import { CodeForm } from "@/components/rsvp/code-form";
import { RsvpFrame } from "@/components/rsvp/rsvp-frame";
import { youForm } from "@/i18n/you";
import { fmtDate } from "@/lib/i18n/format";
import { reminderImageUrl } from "@/lib/reminder/link";
import { fetchReminder, reminderTexts } from "@/lib/reminder/load";
import { guestRsvpLink } from "@/lib/rsvp/link";
import { loadRsvp } from "@/lib/rsvp/page-data";
import { householdReply } from "@/lib/rsvp/stats";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [found, t] = await Promise.all([loadRsvp((await params).code), getTranslations("email")]);
  const w = found?.data.wedding;
  const couple = w ? `${w.partner_a_name} & ${w.partner_b_name}` : null;
  return {
    title: { absolute: couple ? `${t("eyebrowReminder")} · ${couple}` : t("eyebrowReminder") },
    // shown under the link when it's pasted in WhatsApp and other chats
    description: couple ? t("previewReminder", { couple }) : undefined,
    robots: { index: false, follow: false }, // private links: keep out of search engines
  };
}

/** /r/CODE/reminder: one household's reminder to reply, in their language. */
export default async function ReminderPage({ params }: Props) {
  const [found, t, te, locale] = await Promise.all([
    loadRsvp((await params).code),
    getTranslations("rsvp"),
    getTranslations("email"),
    getLocale(),
  ]);

  if (!found) {
    return (
      <RsvpFrame>
        <div className="bg-card mx-auto mt-10 max-w-md rounded-2xl border p-8 shadow-sm">
          <h1 className="text-center text-4xl">{t("notFound")}</h1>
          <p className="text-muted-foreground mt-2 mb-6 text-center">{t("notFoundText")}</p>
          <CodeForm />
        </div>
      </RsvpFrame>
    );
  }

  const { data, languages } = found;
  const w = data.wedding;
  const { code, name } = data.household;
  const couple = `${w.partner_a_name} & ${w.partner_b_name}`;
  const reminder = await fetchReminder({ code });
  const texts = await reminderTexts(
    reminder,
    languages[0] ?? "en",
    locale,
    youForm(data.guests.length),
  );
  // someone who has answered everything gets a thank-you, not another nudge
  const replied =
    householdReply(
      data.guests.map((g) => g.id),
      data.invites,
      data.responses,
    ).status === "replied";

  return (
    <RsvpFrame
      cover={reminderImageUrl(reminder?.image_path)}
      accent={w.accent}
      couple={couple}
      date={w.wedding_date}
      location={w.location}
      languages={languages}
      code={code}
    >
      <ReminderLetter
        dear={t("dear", { name })}
        title={replied ? t("thanks") : (texts.title ?? te("eyebrowReminder"))}
        message={replied ? t("thanksText", { couple }) : (texts.message ?? te("bodyReminder"))}
        replyBy={
          !replied && w.rsvp_deadline && !w.deadline_passed
            ? t("replyBy", { date: fmtDate(w.rsvp_deadline, locale, "long") })
            : null
        }
        button={replied ? t("yourAnswers") : te("button")}
        // same site, so no address in front; ?lang keeps the language shown here
        href={guestRsvpLink("", code, { slug: w.slug, website: !!reminder?.website }, locale)}
        closing={texts.closing ?? te("love")}
        couple={couple}
      />
    </RsvpFrame>
  );
}
