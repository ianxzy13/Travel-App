"use client";

import { useState, useTransition } from "react";
import { Copy, ExternalLink, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { setHouseholdLanguage } from "@/app/app/rsvp/actions";
import { LanguageSelect } from "@/components/language-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { localeInfo } from "@/i18n/locales";
import { reminderLink } from "@/lib/rsvp/reminder";
import { shareLink, useCopy } from "./share";

export type ReminderTarget = {
  id: string;
  name: string;
  code: string;
  /** "" = the couple's own language */
  language: string;
};

/** One reminder page per household: choose its language, then copy or share the link. */
export function ReminderLinksDialog({
  open,
  onOpenChange,
  households,
  languages,
  siteUrl,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  households: ReminderTarget[];
  /** the wedding's languages, the couple's first */
  languages: string[];
  siteUrl: string;
}) {
  const t = useTranslations("rsvpAdmin");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">{t("reminderLink")}</DialogTitle>
          <DialogDescription>{t("reminderLinkText")}</DialogDescription>
        </DialogHeader>
        <ul className="divide-y">
          {households.map((h) => (
            <ReminderRow key={h.id} household={h} languages={languages} siteUrl={siteUrl} />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function ReminderRow({
  household: h,
  languages,
  siteUrl,
}: {
  household: ReminderTarget;
  languages: string[];
  siteUrl: string;
}) {
  const t = useTranslations("rsvpAdmin");
  const g = useTranslations("guests.household");
  const copy = useCopy();
  const coupleLanguage = languages[0] ?? "en";
  const [language, setLanguage] = useState(h.language);
  const [pending, startTransition] = useTransition();
  const link = reminderLink(siteUrl, h.code, language || coupleLanguage);

  // the same setting as in the guest list, so their invitation changes with it
  const choose = (next: string) => {
    const before = language;
    setLanguage(next);
    startTransition(async () => {
      const r = await setHouseholdLanguage(h.id, next);
      if (!r.ok) {
        setLanguage(before);
        toast.error(r.error);
      }
    });
  };

  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <p className="font-medium">{h.name}</p>
      <LanguageSelect
        label={`${g("language")}, ${h.name}`}
        value={language}
        onChange={choose}
        disabled={pending}
        featured={languages.filter((l) => l !== coupleLanguage)}
        empty={{ label: g("sameAsOurs", { language: localeInfo(coupleLanguage).native }) }}
        className="h-10"
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => copy(link)} aria-label={`${t("copyLink")}, ${h.name}`}>
          <Copy aria-hidden /> {t("copyLink")}
        </Button>
        <Button
          variant="outline"
          size="icon"
          // only the link: the page and its preview are already in the guests' language
          onClick={() => shareLink({ url: link }, () => copy(link))}
          aria-label={`${t("reminderLink")}, ${t("shareFor", { name: h.name })}`}
        >
          <Share2 aria-hidden />
        </Button>
        <Button asChild variant="ghost">
          <a href={link} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden /> {t("email.preview")}
          </a>
        </Button>
      </div>
    </li>
  );
}
