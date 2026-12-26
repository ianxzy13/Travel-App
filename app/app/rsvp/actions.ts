"use server";

import { requireFeature } from "@/lib/billing/server";
import { render } from "@react-email/components";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { guestTranslations, householdSizes } from "@/lib/i18n/guest-translations";
import { z } from "zod";
import { RsvpEmail, type RsvpEmailProps } from "@/emails/rsvp-email";
import type { ActionResult } from "@/lib/action-result";
import { emailFrom, getResend } from "@/lib/email/resend";
import { isLocale, isRtl, type Locale } from "@/i18n/locales";
import { localized } from "@/lib/i18n/content";
import { fmtDate } from "@/lib/i18n/format";
import { rsvpErrorMessage, type RsvpData, type RsvpResult } from "@/lib/rsvp/types";
import { inviteUninvitedGuests } from "@/lib/rsvp/invite";
import { rsvpHome } from "@/lib/rsvp/home";
import { guestRsvpLink, type RsvpHome } from "@/lib/rsvp/link";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import {
  mealOptionSchema,
  rsvpPageSchema,
  rsvpPayloadSchema,
  rsvpSettingsSchema,
  sendEmailSchema,
} from "@/lib/validation/rsvp";
import { localeSchema } from "@/lib/validation/languages";
import { canEdit, coupleName, requireUser, requireWedding } from "@/lib/wedding";
import { fail, err, invalid, noPermission } from "@/lib/errors";

async function editor() {
  const { wedding, role } = await requireWedding();
  if (!canEdit(role)) return null;
  return { wedding, supabase: await createClient() };
}

function done(): ActionResult {
  revalidatePath("/app", "layout");
  return { ok: true };
}

// ---------- invitations ----------

/** Invites every guest who has no invitation yet to one event (from the RSVP page). */
export async function inviteUninvited(eventId: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const id = z.uuid().safeParse(eventId);
  if (!id.success) return noPermission();
  const { data: event } = await ctx.supabase
    .from("events")
    .select("id")
    .eq("id", id.data)
    .eq("wedding_id", ctx.wedding.id)
    .maybeSingle();
  if (!event) return noPermission();
  const { error } = await inviteUninvitedGuests(ctx.supabase, ctx.wedding.id, event.id);
  if (error) return fail("inviteUninvited", error);
  return done();
}

// ---------- settings ----------

export async function updateRsvpSettings(input: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = rsvpSettingsSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const v = parsed.data;
  const { error } = await ctx.supabase
    .from("weddings")
    .update({
      rsvp_deadline: v.deadline || null,
      rsvp_contact: v.contact || null,
      rsvp_ask_song: v.askSong,
      rsvp_ask_travel: v.askTravel,
      rsvp_notify_email: v.notifyEmail,
      find_seat_enabled: v.findSeatEnabled,
    })
    .eq("id", ctx.wedding.id);
  if (error) return fail("updateRsvpSettings", error);
  return done();
}

/** The couple's RSVP page: cover photo and their own welcome / thank-you / sorry texts. */
export async function updateRsvpPage(input: unknown): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = rsvpPageSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const v = parsed.data;
  const cover = v.coverPath || null;
  // only a photo uploaded into this wedding's RSVP folder
  if (cover && !cover.startsWith(`${ctx.wedding.id}/rsvp/`)) return noPermission();
  const { error } = await ctx.supabase
    .from("weddings")
    .update({
      rsvp_cover_path: cover,
      rsvp_welcome: v.welcome || null,
      rsvp_thanks: v.thanks || null,
      rsvp_sorry: v.sorry || null,
    })
    .eq("id", ctx.wedding.id);
  if (error) return fail("updateRsvpPage", error);
  const old = ctx.wedding.rsvp_cover_path;
  if (old && old !== cover) await ctx.supabase.storage.from("wedding-files").remove([old]);
  return done();
}

export async function saveMealOption(input: unknown, id?: string): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = mealOptionSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const row = { name: parsed.data.name, description: parsed.data.description || null };

  const { error } = id
    ? await ctx.supabase
        .from("meal_options")
        .update(row)
        .eq("id", id)
        .eq("wedding_id", ctx.wedding.id)
    : // new options appear last (they are ordered by sort_order, then creation time)
      await ctx.supabase.from("meal_options").insert({ ...row, wedding_id: ctx.wedding.id });
  if (error) return fail("saveMealOption", error);
  return done();
}

export async function deleteMealOption(id: string): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const { error } = await ctx.supabase
    .from("meal_options")
    .delete()
    .eq("id", id)
    .eq("wedding_id", ctx.wedding.id);
  if (error) return fail("deleteMealOption", error);
  return done();
}

export async function setEventMealChoice(eventId: string, on: boolean): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const { error } = await ctx.supabase
    .from("events")
    .update({ meal_choice: on })
    .eq("id", eventId)
    .eq("wedding_id", ctx.wedding.id);
  if (error) return fail("setEventMealChoice", error);
  return done();
}

// ---------- recording a reply for a household (paper / phone RSVPs) ----------

export async function loadHouseholdRsvp(code: string): Promise<ActionResult<RsvpData>> {
  await requireWedding();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_rsvp", { p_code: code });
  if (error || !data) return fail("loadHouseholdRsvp", error, "householdNotLoaded");
  return { ok: true, data: data as RsvpData };
}

export async function recordRsvp(
  code: string,
  payload: unknown,
): Promise<ActionResult<RsvpResult>> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = rsvpPayloadSchema.safeParse(payload);
  if (!parsed.success) return await invalid(parsed.error);
  const { data, error } = await ctx.supabase.rpc("submit_rsvp", {
    p_code: code,
    p_payload: parsed.data,
    p_as_couple: true,
  });
  if (error || !data) {
    console.error("[recordRsvp]", error);
    return { ok: false, error: rsvpErrorMessage(error?.message) };
  }
  done();
  return { ok: true, data: data as RsvpResult };
}

// ---------- languages ----------

const householdLanguageSchema = z.object({
  id: z.uuid(),
  language: z.union([z.literal(""), localeSchema]),
});

/** A household's language ("" = the couple's own), as set in the guest list. */
export async function setHouseholdLanguage(id: string, language: string): Promise<ActionResult> {
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = householdLanguageSchema.safeParse({ id, language });
  if (!parsed.success) return noPermission();
  const { error } = await ctx.supabase
    .from("households")
    .update({ preferred_language: parsed.data.language || null })
    .eq("id", parsed.data.id)
    .eq("wedding_id", ctx.wedding.id);
  if (error) return fail("setHouseholdLanguage", error);
  return done();
}

// ---------- invitation emails (reminders are a link: /r/CODE/reminder) ----------

type Wedding = Awaited<ReturnType<typeof requireWedding>>["wedding"];

/** Where guests' RSVP links point: the couple's website when it is live. */
type LinkBase = { siteUrl: string; home: RsvpHome };
async function linkBase(
  supabase: Awaited<ReturnType<typeof createClient>>,
  wedding: Wedding,
): Promise<LinkBase> {
  const [siteUrl, home] = await Promise.all([getSiteUrl(), rsvpHome(supabase, wedding)]);
  return { siteUrl, home };
}

/** The household's own language if they chose one, otherwise the wedding's main language. */
function emailLocale(wedding: Wedding, preferred: string | null | undefined): Locale {
  if (isLocale(preferred)) return preferred;
  const main = wedding.languages?.[0];
  return isLocale(main) ? main : "en";
}

/** Email props and subject, written in the household's language. */
async function emailFor(
  wedding: Wedding,
  note: string,
  household: { name: string; code: string; language?: string | null; people?: number },
  at: LinkBase,
): Promise<{ props: RsvpEmailProps; subject: string }> {
  const locale = emailLocale(wedding, household.language);
  const t = await guestTranslations(locale, "email", household.people);
  const couple = coupleName(wedding);
  // the link opens the couple's website (or the RSVP page) in the same language
  const link = guestRsvpLink(at.siteUrl, household.code, at.home, locale);
  const deadline = wedding.rsvp_deadline ? fmtDate(wedding.rsvp_deadline, locale, "long") : null;
  const place = localized(wedding, locale, ["location"]).location;
  return {
    subject: t("subjectInvite", { couple }),
    props: {
      lang: locale,
      rtl: isRtl(locale),
      text: {
        preview: t("previewInvite", { couple }),
        eyebrow: t("eyebrowInvite"),
        dear: t("dear", { name: household.name }),
        body: t("bodyInvite"),
        button: t("button"),
        replyBy: deadline ? t("replyBy", { date: deadline }) : null,
        fallback: t("fallback", { link, code: household.code }),
        love: t("love"),
        personal: t("personal"),
      },
      couple,
      householdName: household.name,
      dateText: wedding.wedding_date ? fmtDate(wedding.wedding_date, locale, "full") : null,
      location: place,
      deadlineText: deadline,
      link,
      code: household.code,
      note,
      accent: wedding.accent,
    },
  };
}

/** Renders the email as HTML for the preview in the send dialog. */
export async function previewRsvpEmail(
  note: string,
): Promise<ActionResult<{ html: string; subject: string; sms: string }>> {
  const { wedding } = await requireWedding();
  const at = await linkBase(await createClient(), wedding);
  const sms = await smsFor(
    wedding,
    note.slice(0, 300),
    { code: "K7P2QX" },
    coupleName(wedding),
    at,
  );
  const { props, subject } = await emailFor(
    wedding,
    note.slice(0, 1000),
    { name: (await getTranslations("rsvpAdmin.email"))("sampleHousehold"), code: "K7P2QX" },
    at,
  );
  const html = await render(RsvpEmail(props));
  return { ok: true, data: { html, subject, sms } };
}

export type SendSummary = {
  sent: number;
  failed: number;
  /** household names that have nobody with an email address */
  noEmail: string[];
};

/** Sends one email per household (to everyone in it with an email) and logs it. */
export async function sendRsvpEmails(input: unknown): Promise<ActionResult<SendSummary>> {
  const user = await requireUser();
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = sendEmailSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const resend = getResend();
  if (!resend) return await err("emailNotSetUp");

  const { householdIds, note } = parsed.data;
  const { wedding, supabase } = ctx;

  // Load households + guest emails (in batches: ids go in the URL).
  const households: {
    id: string;
    name: string;
    rsvp_code: string;
    preferred_language: string | null;
    managed_by: string | null;
  }[] = [];
  const guests: { id: string; household_id: string; email: string | null }[] = [];
  for (let i = 0; i < householdIds.length; i += 100) {
    const batch = householdIds.slice(i, i + 100);
    const [h, g] = await Promise.all([
      supabase
        .from("households")
        .select("id, name, rsvp_code, preferred_language, managed_by")
        .eq("wedding_id", wedding.id)
        .in("id", batch),
      supabase
        .from("guests")
        .select("id, household_id, email")
        .eq("wedding_id", wedding.id)
        .in("household_id", batch)
        .is("plus_one_of", null)
        .not("email", "is", null)
        .eq("email_unsubscribed", false),
    ]);
    if (h.error || g.error) return fail("sendRsvpEmails", h.error ?? g.error);
    households.push(...h.data);
    guests.push(...g.data);
  }

  // Resolve managed_by → member name + email for personalized sender
  const memberIds = [...new Set(households.map((h) => h.managed_by).filter(Boolean))] as string[];
  const memberProfiles = new Map<string, { name: string; email: string | null }>();
  if (memberIds.length > 0) {
    const { data: members } = await supabase
      .from("wedding_members")
      .select("id, profiles(full_name, email)")
      .in("id", memberIds);
    for (const m of members ?? []) {
      const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      if (p?.full_name) memberProfiles.set(m.id, { name: p.full_name, email: p.email ?? null });
    }
  }

  const emailsByHousehold = new Map<string, string[]>();
  const firstGuestByHousehold = new Map<string, string>();
  for (const g of guests) {
    const email = g.email?.trim().toLowerCase();
    if (!email) continue;
    const list = emailsByHousehold.get(g.household_id) ?? [];
    if (!list.includes(email)) list.push(email);
    emailsByHousehold.set(g.household_id, list);
    if (!firstGuestByHousehold.has(g.household_id)) {
      firstGuestByHousehold.set(g.household_id, g.id);
    }
  }

  const noEmail = households.filter((h) => !emailsByHousehold.has(h.id)).map((h) => h.name);
  const sendable = households.filter((h) => emailsByHousehold.has(h.id));
  const sizes = await householdSizes(
    supabase,
    wedding.id,
    sendable.map((h) => h.id),
  );
  const at = await linkBase(supabase, wedding);
  const siteUrl = at.siteUrl;
  const couple = coupleName(wedding);
  let sent = 0;
  let failed = 0;

  // Resend accepts up to 100 emails per batch request.
  for (let i = 0; i < sendable.length; i += 100) {
    const chunk = sendable.slice(i, i + 100);
    const messages = await Promise.all(
      chunk.map(async (h) => {
        const { props, subject } = await emailFor(
          wedding,
          note,
          {
            name: h.name,
            code: h.rsvp_code,
            language: h.preferred_language,
            people: sizes.get(h.id),
          },
          at,
        );
        const guestId = firstGuestByHousehold.get(h.id);
        if (guestId) {
          props.unsubscribeUrl = `${siteUrl}/r/unsubscribe?code=${h.rsvp_code}&guest=${guestId}`;
        }
        const element = RsvpEmail(props);
        const manager = h.managed_by ? memberProfiles.get(h.managed_by) : null;
        return {
          from: emailFrom(manager?.name ?? couple),
          to: emailsByHousehold.get(h.id)!,
          replyTo: manager?.email ?? user.email,
          subject,
          html: await render(element),
          text: await render(element, { plainText: true }),
        };
      }),
    );

    const { data, error } = await resend.batch.send(messages);
    const ids = data?.data ?? [];
    if (error) console.error("[sendRsvpEmails] Resend error", error);

    const rows = chunk.map((h, idx) => ({
      wedding_id: wedding.id,
      household_id: h.id,
      kind: "invitation" as const,
      to_emails: emailsByHousehold.get(h.id)!,
      resend_id: error ? null : (ids[idx]?.id ?? null),
      status: error ? ("failed" as const) : ("sent" as const),
      error: error ? error.message.slice(0, 500) : null,
      sent_by: user.id,
    }));
    const { error: logError } = await supabase.from("email_sends").insert(rows);
    if (logError) console.error("[sendRsvpEmails] log", logError);

    if (error) failed += chunk.length;
    else sent += chunk.length;
  }

  revalidatePath("/app/rsvp");
  if (sent === 0 && failed > 0) {
    return { ok: false, error: (await getTranslations("rsvpAdmin.email"))("refused") };
  }
  return { ok: true, data: { sent, failed, noEmail } };
}

// ---------- SMS invitations ----------

/** The SMS text, in the household's language (like the emails). */
async function smsFor(
  wedding: Wedding,
  note: string,
  household: { code: string; language?: string | null; people?: number },
  sender: string,
  at: LinkBase,
) {
  const locale = emailLocale(wedding, household.language);
  const t = await guestTranslations(locale, "email", household.people);
  const link = guestRsvpLink(at.siteUrl, household.code, at.home, locale);
  const body = t("smsInvite", { sender, link });
  return note ? `${body}\n${note}` : body;
}

type SmsSummary = { sent: number; failed: number; noPhone: string[] };

export async function sendRsvpSms(input: unknown): Promise<ActionResult<SmsSummary>> {
  const user = await requireUser();
  const ctx = await editor();
  if (!ctx) return noPermission();
  const parsed = sendEmailSchema.safeParse(input);
  if (!parsed.success) return await invalid(parsed.error);
  const locked = await requireFeature(ctx.wedding.id, "sms");
  if (locked) return locked;

  const { getTwilio, twilioFrom } = await import("@/lib/sms/twilio");
  const tw = getTwilio();
  if (!tw) return { ok: false, error: "SMS is not configured (TWILIO_ACCOUNT_SID)." };

  const { householdIds, note } = parsed.data;
  const { wedding, supabase } = ctx;

  const households: {
    id: string;
    name: string;
    rsvp_code: string;
    preferred_language: string | null;
    managed_by: string | null;
  }[] = [];
  const guestPhones: { household_id: string; phone: string }[] = [];

  for (let i = 0; i < householdIds.length; i += 100) {
    const batch = householdIds.slice(i, i + 100);
    const [h, g] = await Promise.all([
      supabase
        .from("households")
        .select("id, name, rsvp_code, preferred_language, managed_by")
        .eq("wedding_id", wedding.id)
        .in("id", batch),
      supabase
        .from("guests")
        .select("id, household_id, phone")
        .eq("wedding_id", wedding.id)
        .in("household_id", batch)
        .is("plus_one_of", null)
        .not("phone", "is", null),
    ]);
    if (h.error || g.error) return fail("sendRsvpSms", h.error ?? g.error);
    households.push(...h.data);
    for (const guest of g.data) {
      if (guest.phone?.trim()) {
        guestPhones.push({ household_id: guest.household_id, phone: guest.phone.trim() });
      }
    }
  }

  // Resolve managed_by → member name for personalized SMS
  const memberIds = [...new Set(households.map((h) => h.managed_by).filter(Boolean))] as string[];
  const memberNames = new Map<string, string>();
  if (memberIds.length > 0) {
    const { data: members } = await supabase
      .from("wedding_members")
      .select("id, profiles(full_name)")
      .in("id", memberIds);
    for (const m of members ?? []) {
      const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      if (p?.full_name) memberNames.set(m.id, p.full_name);
    }
  }

  const phoneByHousehold = new Map<string, string>();
  for (const gp of guestPhones) {
    if (!phoneByHousehold.has(gp.household_id)) {
      phoneByHousehold.set(gp.household_id, gp.phone);
    }
  }

  const at = await linkBase(supabase, wedding);
  const couple = coupleName(wedding);
  const from = twilioFrom();
  const noPhone = households.filter((h) => !phoneByHousehold.has(h.id)).map((h) => h.name);
  const sendable = households.filter((h) => phoneByHousehold.has(h.id));
  let sent = 0;
  let failed = 0;

  const sizes = await householdSizes(
    supabase,
    wedding.id,
    sendable.map((h) => h.id),
  );
  for (const h of sendable) {
    const phone = phoneByHousehold.get(h.id)!;
    const sender = (h.managed_by ? memberNames.get(h.managed_by) : null) ?? couple;
    const body = await smsFor(
      wedding,
      note,
      { code: h.rsvp_code, language: h.preferred_language, people: sizes.get(h.id) },
      sender,
      at,
    );

    try {
      const msg = await tw.messages.create({ from, to: phone, body });
      await supabase.from("sms_sends").insert({
        wedding_id: wedding.id,
        household_id: h.id,
        kind: "invitation",
        to_phone: phone,
        twilio_sid: msg.sid,
        status: "sent",
        sent_by: user.id,
      });
      sent++;
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message.slice(0, 500) : "Unknown error";
      console.error("[sendRsvpSms]", errMsg);
      await supabase.from("sms_sends").insert({
        wedding_id: wedding.id,
        household_id: h.id,
        kind: "invitation",
        to_phone: phone,
        status: "failed",
        error: errMsg,
        sent_by: user.id,
      });
      failed++;
    }
  }

  revalidatePath("/app/rsvp");
  return { ok: true, data: { sent, failed, noPhone } };
}

// ---------- notifications ----------

export async function markNotificationsRead(ids?: string[]): Promise<ActionResult> {
  const user = await requireUser();
  const { wedding } = await requireWedding();
  const supabase = await createClient();
  let query = supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("wedding_id", wedding.id)
    .is("read_at", null);
  if (ids) {
    if (!z.array(z.uuid()).max(100).safeParse(ids).success) return noPermission();
    query = query.in("id", ids);
  }
  const { error } = await query;
  if (error) return fail("markNotificationsRead", error);
  revalidatePath("/app", "layout");
  return { ok: true };
}
