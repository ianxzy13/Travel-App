"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Check, Copy, ExternalLink, MessageSquareText, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { setHouseholdLanguage } from "@/app/app/reminders/actions";
import { PageHeader } from "@/components/app/page-header";
import { LanguageSelect } from "@/components/language-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { localeInfo } from "@/i18n/locales";
import { normalize } from "@/lib/guests/filter";
import { ReminderCard, type ReminderSetup } from "./reminder-card";

type Household = {
  id: string;
  name: string;
  guests: string[];
  partial: boolean;
  /** "" = the wedding's main language */
  language: string;
  link: string;
  /** a short text with the link, in the household's language */
  message: string;
};

type Props = {
  /** households that haven't (fully) replied */
  households: Household[];
  anyInvited: boolean;
  /** the reminder for a group chat */
  pageLink: string;
  /** the wedding's languages, main first */
  languages: string[];
  canEdit: boolean;
  needsDatabase: boolean;
  reminder: ReminderSetup;
};

/** Copies `text`; the icon turns into a check so it's clear who is done. */
function CopyButton({
  text,
  label,
  icon: Icon = Copy,
  variant = "outline",
  name,
}: {
  text: string;
  label: string;
  icon?: typeof Copy;
  variant?: "outline" | "ghost" | "default";
  /** whose link it is, for screen readers */
  name?: string;
}) {
  const t = useTranslations("rsvpAdmin");
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant={variant}
      aria-label={name ? `${label}: ${name}` : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast.success(t("linkCopied"));
        } catch {
          toast.error(t("copyFailed"));
        }
      }}
    >
      {copied ? <Check aria-hidden /> : <Icon aria-hidden />} {label}
    </Button>
  );
}

export function RemindersPage({
  households,
  anyInvited,
  pageLink,
  languages,
  canEdit,
  needsDatabase,
  reminder,
}: Props) {
  const t = useTranslations("rsvpAdmin.reminders");
  const ta = useTranslations("rsvpAdmin");
  const [search, setSearch] = useState("");
  const visible = useMemo(() => {
    const words = normalize(search).split(/\s+/).filter(Boolean);
    return households.filter((h) => {
      const hay = normalize([h.name, ...h.guests].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }, [households, search]);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <Tabs defaultValue="links" className="gap-6">
        <TabsList>
          <TabsTrigger value="links">{t("links")}</TabsTrigger>
          <TabsTrigger value="page">{t("page")}</TabsTrigger>
        </TabsList>

        <TabsContent value="links" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-2xl">{t("everyone")}</CardTitle>
              <CardDescription>{t("everyoneText")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <p className="bg-muted w-full truncate rounded-md px-3 py-2 text-sm" dir="ltr">
                {pageLink}
              </p>
              <CopyButton text={pageLink} label={t("copyLink")} variant="default" />
              <Button asChild size="sm" variant="ghost">
                <a href={pageLink} target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden /> {t("open")}
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-2xl">{t("each")}</CardTitle>
              <CardDescription>{t("eachText")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {households.length === 0 ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  {anyInvited ? t("done") : ta("nothingText")}
                </p>
              ) : (
                <>
                  <div className="relative">
                    <Search
                      className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
                      aria-hidden
                    />
                    <Input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={ta("search")}
                      aria-label={ta("searchLabel")}
                      className="ps-9"
                    />
                  </div>
                  {visible.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center text-sm">
                      {ta("noMatch")}
                    </p>
                  ) : (
                    <ul className="divide-y rounded-md border">
                      {visible.map((h) => (
                        <HouseholdRow
                          key={h.id}
                          household={h}
                          languages={languages}
                          canEdit={canEdit}
                        />
                      ))}
                    </ul>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="page">
          <ReminderCard
            reminder={reminder}
            languages={languages}
            readOnly={!canEdit}
            needsDatabase={needsDatabase}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}

function HouseholdRow({
  household: h,
  languages,
  canEdit,
}: {
  household: Household;
  languages: string[];
  canEdit: boolean;
}) {
  const t = useTranslations("rsvpAdmin.reminders");
  const ta = useTranslations("rsvpAdmin");
  const tl = useTranslations("guests.household");
  const [pending, startTransition] = useTransition();
  // shows the picked language at once; goes back by itself if saving fails
  const [language, setLanguage] = useOptimistic(h.language);

  return (
    <li className="flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:gap-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{h.name}</p>
        <p className="text-muted-foreground truncate text-xs">
          {h.partial && `${ta("status.partial")} · `}
          {h.guests.join(", ")}
        </p>
      </div>
      <LanguageSelect
        label={`${tl("language")}, ${h.name}`}
        value={language}
        disabled={!canEdit || pending}
        featured={languages.slice(1)}
        empty={{ label: tl("sameAsOurs", { language: localeInfo(languages[0]).native }) }}
        onChange={(code) =>
          startTransition(async () => {
            setLanguage(code);
            const r = await setHouseholdLanguage(h.id, code);
            if (!r.ok) toast.error(r.error);
          })
        }
        className="h-10 lg:w-56"
      />
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={h.link} label={t("copyLink")} name={h.name} />
        <CopyButton
          text={h.message}
          label={t("copyMessage")}
          icon={MessageSquareText}
          variant="ghost"
          name={h.name}
        />
        <Button asChild size="icon-sm" variant="ghost">
          <a href={h.link} target="_blank" rel="noreferrer" aria-label={`${t("open")}: ${h.name}`}>
            <ExternalLink aria-hidden />
          </a>
        </Button>
      </div>
    </li>
  );
}
