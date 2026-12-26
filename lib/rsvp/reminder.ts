import type { RsvpData } from "./types";

/** The reminder page for one household, always opening in `lang`. Paste it anywhere. */
export function reminderLink(siteUrl: string, code: string, lang: string) {
  return `${siteUrl}/r/${code}/reminder?lang=${lang}`;
}

/** Has everyone in the household answered for every event they are invited to? */
export function hasRepliedToAll({ invites, responses }: Pick<RsvpData, "invites" | "responses">) {
  const answered = new Set(responses.map((r) => `${r.guest_id}:${r.event_id}`));
  return invites.length > 0 && invites.every((i) => answered.has(`${i.guest_id}:${i.event_id}`));
}
