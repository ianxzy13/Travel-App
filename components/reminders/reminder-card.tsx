"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { saveReminder, saveReminderTranslations } from "@/app/app/reminders/actions";
import { FormField } from "@/components/form-field";
import { TranslationsDialog } from "@/components/translations-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageSlot } from "@/components/website/editor/image-slot";
import type { Translations } from "@/lib/database.types";
import { reminderSchema, type ReminderValues } from "@/lib/validation/reminder";

export type ReminderSetup = {
  weddingId: string;
  values: ReminderValues;
  imageUrl: string | null;
  translations: Translations;
  /** the standard texts in the wedding's main language, shown in empty boxes */
  standard: { title: string; message: string; closing: string };
};

/** "Your reminder": the couple's picture and words, like "Your RSVP page". */
export function ReminderCard({
  reminder,
  languages,
  readOnly,
  needsDatabase,
}: {
  reminder: ReminderSetup;
  /** the wedding's languages, main first */
  languages: string[];
  readOnly: boolean;
  /** the reminder table isn't in the database yet, so nothing can be saved */
  needsDatabase: boolean;
}) {
  const t = useTranslations("rsvpAdmin.reminders");
  const tp = useTranslations("rsvpAdmin.page");
  const [pending, startTransition] = useTransition();
  const [imageUrl, setImageUrl] = useState(reminder.imageUrl);
  const form = useForm({ resolver: zodResolver(reminderSchema), defaultValues: reminder.values });
  const { errors, isDirty } = form.formState;
  const imagePath = form.watch("imagePath");
  const [title, message, closing] = form.watch(["title", "message", "closing"]);
  const disabled = readOnly || needsDatabase;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveReminder(values);
      if (result.ok) {
        toast.success(t("saved"));
        form.reset(values);
      } else toast.error(result.error);
    }),
  );

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="font-serif text-2xl">{t("page")}</CardTitle>
        <CardDescription>{tp("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {needsDatabase && (
          <p role="status" className="bg-warning/10 mb-6 flex gap-3 rounded-md p-4 text-sm">
            <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden /> {t("needsDatabase")}
          </p>
        )}
        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <div className="space-y-2">
            <p className="text-sm font-medium">{tp("cover")}</p>
            <ImageSlot
              weddingId={reminder.weddingId}
              folder="reminder"
              path={imagePath || null}
              url={imageUrl}
              label={tp("coverAdd")}
              aspect="aspect-[2/1]"
              disabled={disabled}
              onChange={(next) => {
                form.setValue("imagePath", next?.path ?? "", { shouldDirty: true });
                setImageUrl(next?.url ?? null);
              }}
            />
          </div>
          <FormField id="reminder-title" label={t("headline")} error={errors.title?.message}>
            {(aria) => (
              <Input
                {...aria}
                maxLength={120}
                placeholder={reminder.standard.title}
                disabled={disabled}
                {...form.register("title")}
              />
            )}
          </FormField>
          <FormField id="reminder-message" label={t("message")} error={errors.message?.message}>
            {(aria) => (
              <Textarea
                {...aria}
                rows={6}
                maxLength={4000}
                placeholder={reminder.standard.message}
                disabled={disabled}
                {...form.register("message")}
              />
            )}
          </FormField>
          <FormField id="reminder-closing" label={t("closing")} error={errors.closing?.message}>
            {(aria) => (
              <Input
                {...aria}
                maxLength={300}
                placeholder={reminder.standard.closing}
                disabled={disabled}
                {...form.register("closing")}
              />
            )}
          </FormField>
          {!disabled && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {languages.length > 1 && (
                <TranslationsDialog
                  title={t("page")}
                  fields={[
                    { key: "title", label: t("headline"), max: 120 },
                    { key: "message", label: t("message"), multiline: true, max: 4000 },
                    { key: "closing", label: t("closing"), max: 300 },
                  ]}
                  source={{ title, message, closing }}
                  mainLanguage={languages[0]}
                  languages={languages.slice(1)}
                  value={reminder.translations}
                  onSave={saveReminderTranslations}
                />
              )}
              <Button type="submit" className="ms-auto" disabled={pending || !isDirty}>
                {pending && <Loader2 className="animate-spin" aria-hidden />}
                {tp("save")}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
