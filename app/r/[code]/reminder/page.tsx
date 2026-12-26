import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CodeForm } from "@/components/rsvp/code-form";
import { RsvpFrame } from "@/components/rsvp/rsvp-frame";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/i18n/format";
import { coverUrl, loadRsvp } from "@/lib/rsvp/page-data";
import { hasRepliedToAll } from "@/lib/rsvp/reminder";

type Props = { params: Promise<{ code: string }> };

// The title and text also show in the link preview in WhatsApp, Viber, Messenger…
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [found, t, e] = await Promise.all([
    loadRsvp((await params).code),
    getTranslations("rsvp"),
    getTranslations("email"),
  ]);
  const robots = { index: false, follow: false }; // private links: keep out of search engines
  if (!found) return { title: { absolute: t("title") }, robots };
  const w = found.data.wedding;
  const couple = `${w.partner_a_name} & ${w.partner_b_name}`;
  const title = `${e("eyebrowReminder")} · ${couple}`;
  const description = e("previewReminder", { couple });
  return {
    title: { absolute: title },
    description,
    openGraph: { type: "website", title, description },
    robots,
  };
}

/** A kind reminder to reply, as a page the couple can paste anywhere (/r/CODE/reminder). */
export default async function ReminderPage({ params }: Props) {
  const [found, t, e, locale] = await Promise.all([
    loadRsvp((await params).code),
    getTranslations("rsvp"),
    getTranslations("email"),
    getLocale(),
  ]);

  if (!found) {
    return (
      <RsvpFrame>
        <div className="bg-card mx-auto mt-10 max-w-md rounded-md border p-8">
          <h1 className="text-center text-4xl">{t("notFound")}</h1>
          <p className="text-muted-foreground mt-2 mb-6 text-center">{t("notFoundText")}</p>
          <CodeForm />
        </div>
      </RsvpFrame>
    );
  }

  const { data, languages } = found;
  const w = data.wedding;
  const couple = `${w.partner_a_name} & ${w.partner_b_name}`;
  const deadline = w.rsvp_deadline ? fmtDate(w.rsvp_deadline, locale, "long") : null;
  const replied = hasRepliedToAll(data);
  const closed = w.deadline_passed;

  // the link may be opened again after they replied, or after the deadline
  const text = closed
    ? `${t("closed")} ${w.rsvp_contact ? t("closedContact", { contact: w.rsvp_contact }) : t("closedNoContact")}`
    : replied
      ? deadline
        ? t("thanksTextUntil", { couple, date: deadline })
        : t("thanksText", { couple })
      : e("bodyReminder");

  return (
    <RsvpFrame
      cover={await coverUrl(w.rsvp_cover_path)}
      accent={w.accent}
      couple={couple}
      date={w.wedding_date}
      location={w.location}
      languages={languages}
      code={data.household.code}
    >
      <section className="bg-card rounded-md border px-6 py-10 text-center sm:px-12">
        {data.invites.length === 0 ? (
          <p>{t("nothingYet")}</p>
        ) : (
          <>
            {!replied && !closed && (
              <p className="eyebrow text-primary-ink">{e("eyebrowReminder")}</p>
            )}
            <h2 className="mt-4 text-2xl sm:text-3xl">
              {replied ? t("thanks") : e("dear", { name: data.household.name })}
            </h2>
            <p className="mx-auto mt-4 max-w-prose leading-relaxed">{text}</p>
            {deadline && !replied && !closed && (
              <p className="text-muted-foreground mt-2">{e("replyBy", { date: deadline })}</p>
            )}
            <Button asChild size="lg" className="mt-8">
              {/* a normal link: the reply page loads fresh, in the language shown here */}
              <a href={`/r/${data.household.code}?lang=${locale}`}>
                {closed ? t("yourAnswers") : replied ? t("change") : e("button")}
              </a>
            </Button>
            {!closed && (
              <p className="mt-10">
                {e("love")}
                <br />
                {couple}
              </p>
            )}
          </>
        )}
      </section>
    </RsvpFrame>
  );
}
