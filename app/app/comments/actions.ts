"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { mentionedIds } from "@/lib/comments/mentions";
import { err, fail, noPermission } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { loadMembers } from "@/lib/tasks/load";
import { requireUser, requireWedding } from "@/lib/wedding";

const subjectSchema = z.object({
  type: z.enum(["task", "vendor", "venue", "guest"]),
  id: z.uuid(),
});
export type CommentTarget = z.infer<typeof subjectSchema>;

export type ThreadComment = {
  id: string;
  body: string;
  authorId: string;
  mentions: string[];
  createdAt: string;
};

export type Thread = {
  comments: ThreadComment[];
  members: { id: string; name: string }[];
  userId: string;
};

const TABLES = { task: "tasks", vendor: "vendors", venue: "venues", guest: "guests" } as const;

/** Comments on one to-do, vendor, venue or guest, plus who can be @mentioned. */
export async function loadThread(target: CommentTarget): Promise<Thread | null> {
  const user = await requireUser();
  const { wedding } = await requireWedding();
  const s = subjectSchema.safeParse(target);
  if (!s.success) return null;
  const sb = await createClient();
  const [rows, members] = await Promise.all([
    s.data.type === "task"
      ? sb
          .from("task_comments")
          .select("id, body, author_id, mentions, created_at")
          .eq("task_id", s.data.id)
          .order("created_at")
      : sb
          .from("comments")
          .select("id, body, author_id, mentions, created_at")
          .eq("wedding_id", wedding.id)
          .eq("subject_type", s.data.type)
          .eq("subject_id", s.data.id)
          .order("created_at"),
    loadMembers(sb, wedding.id),
  ]);
  return {
    comments: (rows.data ?? []).map((c) => ({
      id: c.id,
      body: c.body,
      authorId: c.author_id,
      mentions: c.mentions ?? [],
      createdAt: c.created_at,
    })),
    members: members.map((m) => ({ id: m.id, name: m.name })),
    userId: user.id,
  };
}

/** Adds a comment; everyone @mentioned in it gets a notification (database trigger). */
export async function postComment(
  target: CommentTarget,
  body: string,
): Promise<ActionResult<ThreadComment>> {
  const user = await requireUser();
  const { wedding } = await requireWedding();
  const s = subjectSchema.safeParse(target);
  if (!s.success) return noPermission();
  const text = body.trim();
  if (!text || text.length > 2000) return await err("generic");
  const sb = await createClient();

  // the to-do / vendor / venue / guest must belong to this wedding
  const { data: subject } = await sb
    .from(TABLES[s.data.type])
    .select("id")
    .eq("id", s.data.id)
    .eq("wedding_id", wedding.id)
    .maybeSingle();
  if (!subject) return noPermission();

  const members = await loadMembers(sb, wedding.id);
  const mentions = mentionedIds(text, members).filter((m) => m !== user.id);
  const fields = "id, body, author_id, mentions, created_at";
  const { data, error } =
    s.data.type === "task"
      ? await sb
          .from("task_comments")
          .insert({
            task_id: s.data.id,
            wedding_id: wedding.id,
            author_id: user.id,
            body: text,
            mentions,
          })
          .select(fields)
          .single()
      : await sb
          .from("comments")
          .insert({
            wedding_id: wedding.id,
            subject_type: s.data.type,
            subject_id: s.data.id,
            author_id: user.id,
            body: text,
            mentions,
          })
          .select(fields)
          .single();
  if (error) return fail("postComment", error);
  logActivity(wedding.id, user.id, "comment.add");
  return {
    ok: true,
    data: {
      id: data.id,
      body: data.body,
      authorId: data.author_id,
      mentions: data.mentions ?? [],
      createdAt: data.created_at,
    },
  };
}

/** Deletes your own comment (the database only lets authors delete). */
export async function removeComment(
  type: CommentTarget["type"],
  commentId: string,
): Promise<ActionResult> {
  await requireUser();
  await requireWedding();
  if (!z.uuid().safeParse(commentId).success) return noPermission();
  const sb = await createClient();
  const { error } = await sb
    .from(type === "task" ? "task_comments" : "comments")
    .delete()
    .eq("id", commentId);
  if (error) return fail("removeComment", error);
  return { ok: true };
}
