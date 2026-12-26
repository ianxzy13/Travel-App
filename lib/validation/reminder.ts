import { v } from "@/lib/i18n/validation";
import { z } from "zod";

export const REMINDER_TEXT_FIELDS = ["title", "message", "closing"] as const;

/** The couple's own reminder page (empty = the standard text). */
export const reminderSchema = z.object({
  imagePath: z.string().max(300),
  title: z.string().trim().max(120, v("tooLong", 120)),
  message: z.string().trim().max(4000, v("tooLong", 4000)),
  closing: z.string().trim().max(300, v("tooLong", 300)),
});

export type ReminderValues = z.infer<typeof reminderSchema>;
