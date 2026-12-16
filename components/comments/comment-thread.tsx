"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  loadThread,
  postComment,
  removeComment,
  type CommentTarget,
  type Thread,
} from "@/app/app/comments/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  matchMembers,
  mentionQuery,
  splitMentions,
  type Mentionable,
} from "@/lib/comments/mentions";
import { relative } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

/**
 * Comments on a to-do, vendor, venue or guest. Typing "@" lists the people
 * planning the wedding; whoever is mentioned gets a notification.
 */
export function CommentThread({
  target,
  className,
  heading = true,
}: {
  target: CommentTarget;
  className?: string;
  /** false when the thread already sits under its own title (e.g. a tab) */
  heading?: boolean;
}) {
  const t = useTranslations("comments");
  const locale = useLocale();
  const [thread, setThread] = useState<Thread | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const inputId = useId();

  useEffect(() => {
    let live = true;
    setThread(null);
    loadThread(target).then((r) => live && setThread(r));
    return () => {
      live = false;
    };
  }, [target.type, target.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const others = useMemo(
    () => (thread ? thread.members.filter((m) => m.id !== thread.userId) : []),
    [thread],
  );
  const names = useMemo(() => new Map(thread?.members.map((m) => [m.id, m.name])), [thread]);
  const matches = query ? matchMembers(query.query, others) : [];
  const picking = matches.length > 0;

  function onType(value: string, caret: number) {
    setText(value);
    setQuery(mentionQuery(value, caret));
    setActive(0);
  }

  function pick(m: Mentionable) {
    if (!query) return;
    const caret = box.current?.selectionStart ?? text.length;
    const next = `${text.slice(0, query.start)}@${m.name} ${text.slice(caret)}`;
    const pos = query.start + m.name.length + 2;
    setText(next);
    setQuery(null);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(pos, pos);
    });
  }

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    const r = await postComment(target, body);
    setSending(false);
    if (!r.ok) return void toast.error(r.error);
    setThread((th) => th && { ...th, comments: [...th.comments, r.data] });
    setText("");
    setQuery(null);
    if (r.data.mentions.length) {
      toast.success(
        t("notified", {
          names: r.data.mentions.map((id) => names.get(id) ?? t("someone")).join(", "),
        }),
      );
    }
  }

  return (
    <section
      className={cn("space-y-4", className)}
      aria-labelledby={heading ? `${inputId}-h` : undefined}
    >
      {heading && (
        <div>
          <h3 id={`${inputId}-h`} className="text-xl">
            {t("title")}
          </h3>
          <p className="text-muted-foreground text-sm">{t("hint")}</p>
        </div>
      )}

      {!thread ? (
        <div className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" aria-hidden /> {t("loading")}
        </div>
      ) : thread.comments.length === 0 ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <MessageSquare className="size-4" aria-hidden /> {t("empty")}
        </p>
      ) : (
        <ul className="space-y-2">
          {thread.comments.map((c) => (
            <li key={c.id} className="bg-muted rounded-md px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{names.get(c.authorId) ?? t("someone")}</span>
                <span className="text-muted-foreground flex items-center gap-1 text-xs">
                  <time dateTime={c.createdAt}>{relative(c.createdAt, locale)}</time>
                  {c.authorId === thread.userId && (
                    <ConfirmDialog
                      trigger={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="hover:text-destructive"
                          aria-label={t("delete")}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      }
                      title={t("deleteTitle")}
                      description={c.body.slice(0, 140)}
                      onConfirm={async () => {
                        const r = await removeComment(target.type, c.id);
                        if (!r.ok) {
                          toast.error(r.error);
                          return false;
                        }
                        setThread(
                          (th) =>
                            th && { ...th, comments: th.comments.filter((x) => x.id !== c.id) },
                        );
                      }}
                    />
                  )}
                </span>
              </div>
              <p className="mt-1 break-words whitespace-pre-wrap">
                {splitMentions(c.body, thread.members, c.mentions).map((part, i) =>
                  part.mention ? (
                    <span key={i} className="text-primary-ink font-medium">
                      {part.text}
                    </span>
                  ) : (
                    part.text
                  ),
                )}
              </p>
            </li>
          ))}
        </ul>
      )}

      {thread && (
        <div className="relative space-y-2">
          <label htmlFor={inputId} className="sr-only">
            {t("placeholder")}
          </label>
          <div className="flex items-end gap-2">
            <Textarea
              ref={box}
              id={inputId}
              value={text}
              rows={2}
              maxLength={2000}
              placeholder={others.length ? t("placeholder") : t("placeholderAlone")}
              role="combobox"
              aria-expanded={picking}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={picking ? `${listId}-${active}` : undefined}
              onChange={(e) => onType(e.target.value, e.target.selectionStart)}
              onSelect={(e) =>
                setQuery(mentionQuery(e.currentTarget.value, e.currentTarget.selectionStart))
              }
              onBlur={() => setTimeout(() => setQuery(null), 150)}
              onKeyDown={(e) => {
                if (picking) {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const step = e.key === "ArrowDown" ? 1 : -1;
                    setActive((a) => (a + step + matches.length) % matches.length);
                    return;
                  }
                  if (e.key === "Enter" || e.key === "Tab") {
                    e.preventDefault();
                    pick(matches[active] ?? matches[0]);
                    return;
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    setQuery(null);
                    return;
                  }
                }
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              className="min-h-10 flex-1 resize-none"
            />
            <Button
              type="button"
              size="icon"
              aria-label={t("send")}
              disabled={sending || !text.trim()}
              onClick={() => void send()}
            >
              {sending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Send className="rtl:rotate-180" aria-hidden />
              )}
            </Button>
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-label={t("people")}
            hidden={!picking}
            className="bg-popover absolute inset-x-0 bottom-full z-10 mb-1 max-h-60 overflow-y-auto rounded-md border p-1 shadow-lg"
          >
            {matches.map((m, i) => (
              <li
                key={m.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(m);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm",
                  i === active && "bg-primary-soft",
                )}
              >
                {m.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
