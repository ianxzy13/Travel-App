/** @mentions in comment threads: finding them while typing, keeping them, showing them. */

export type Mentionable = { id: string; name: string };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "@Ana" counts only when the name ends there (not "@Anabel"). */
function mentionPattern(name: string) {
  return new RegExp(`@${escape(name)}(?![\\p{L}\\p{N}_])`, "u");
}

/**
 * The members still mentioned in the text. People picked from the list whose
 * "@Name" was later deleted from the text are dropped; a name typed out in
 * full without the list still counts.
 */
export function mentionedIds(text: string, members: Mentionable[]): string[] {
  const ids = new Set<string>();
  for (const m of members) {
    if (m.name && mentionPattern(m.name).test(text)) ids.add(m.id);
  }
  return [...ids];
}

/**
 * The "@que" being typed just before the cursor, or null. It starts at an "@"
 * that opens the text or follows a space/new line, and may hold one space
 * ("@Ana Ma") so two-word names can be searched.
 */
export function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at < 0) return null;
  if (at > 0 && !/\s/.test(before[at - 1])) return null;
  const query = before.slice(at + 1);
  if (query.length > 40 || /\n/.test(query) || (query.match(/ /g)?.length ?? 0) > 1) return null;
  return { start: at, query };
}

/** Members whose name matches what's typed after "@" (start of any word, any case, no accents needed). */
export function matchMembers(query: string, members: Mentionable[], limit = 6): Mentionable[] {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
  const q = fold(query.trim());
  if (!q) return members.slice(0, limit);
  return members
    .filter((m) => {
      const n = fold(m.name);
      return n.startsWith(q) || n.split(/\s+/).some((w) => w.startsWith(q));
    })
    .slice(0, limit);
}

/** Splits a comment into plain text and the names of the people it mentions, for highlighting. */
export function splitMentions(
  text: string,
  members: Mentionable[],
  mentioned: string[],
): { text: string; mention: boolean }[] {
  const names = members
    .filter((m) => mentioned.includes(m.id) && m.name)
    .map((m) => m.name)
    .sort((a, b) => b.length - a.length);
  if (!names.length) return [{ text, mention: false }];
  const re = new RegExp(`(@(?:${names.map(escape).join("|")}))(?![\\p{L}\\p{N}_])`, "gu");
  const out: { text: string; mention: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), mention: false });
    out.push({ text: m[0], mention: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), mention: false });
  return out;
}
