-- =============================================================
-- Vow – Phase 14 (last part): comments on vendors, venues and guests,
-- and @mentions in every comment thread (to-dos too).
-- A mentioned person gets an in-app notification in their language.
-- Safe to run more than once (e.g. again in the Supabase SQL editor).
-- =============================================================

-- 1. Who a to-do comment mentions
alter table public.task_comments
  add column if not exists mentions uuid[] not null default '{}'
    check (cardinality(mentions) <= 20);

-- 2. Comments on vendors, venues and guests (one table for all three)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  subject_type text not null check (subject_type in ('vendor', 'venue', 'guest')),
  subject_id uuid not null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  mentions uuid[] not null default '{}' check (cardinality(mentions) <= 20),
  created_at timestamptz not null default now()
);
create index if not exists comments_subject_idx
  on public.comments (subject_type, subject_id, created_at);
create index if not exists comments_wedding_idx on public.comments (wedding_id);
alter table public.comments enable row level security;

drop policy if exists "comments_select" on public.comments;
create policy "comments_select" on public.comments for select to authenticated
  using (public.is_wedding_member(wedding_id));
drop policy if exists "comments_insert" on public.comments;
create policy "comments_insert" on public.comments for insert to authenticated
  with check (public.is_wedding_member(wedding_id) and author_id = auth.uid());
drop policy if exists "comments_delete" on public.comments;
create policy "comments_delete" on public.comments for delete to authenticated
  using (author_id = auth.uid());

-- The subject is deleted → its comments go too (no foreign key: three tables).
create or replace function public.comments_cleanup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.comments where subject_type = tg_argv[0] and subject_id = old.id;
  return old;
end;
$$;

drop trigger if exists vendors_comments_cleanup on public.vendors;
create trigger vendors_comments_cleanup after delete on public.vendors
  for each row execute function public.comments_cleanup('vendor');
drop trigger if exists venues_comments_cleanup on public.venues;
create trigger venues_comments_cleanup after delete on public.venues
  for each row execute function public.comments_cleanup('venue');
drop trigger if exists guests_comments_cleanup on public.guests;
create trigger guests_comments_cleanup after delete on public.guests
  for each row execute function public.comments_cleanup('guest');

-- 3. "X mentioned you" → one notification per mentioned member (not the author)
create or replace function public.comments_notify_mentions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text;
  kind text;
  subject text;
  link text;
begin
  if cardinality(new.mentions) = 0 then return new; end if;

  select coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1), 'Someone') into who
    from public.profiles p where p.id = new.author_id;

  if tg_table_name = 'task_comments' then
    kind := 'task';
    select t.title into subject from public.tasks t where t.id = new.task_id;
    link := '/app/tasks?task=' || new.task_id;
  else
    kind := new.subject_type;
    if kind = 'vendor' then
      select v.name into subject from public.vendors v where v.id = new.subject_id;
      link := '/app/vendors?vendor=' || new.subject_id;
    elsif kind = 'venue' then
      select v.name into subject from public.venues v where v.id = new.subject_id;
      link := '/app/venues?venue=' || new.subject_id;
    else
      select trim(g.first_name || ' ' || g.last_name) into subject
        from public.guests g where g.id = new.subject_id;
      link := '/app/guests?guest=' || new.subject_id;
    end if;
  end if;

  insert into public.notifications (wedding_id, user_id, type, title, body, link, data)
  select new.wedding_id, m.user_id, 'mention',
    coalesce(who, 'Someone') || ' mentioned you',
    left(new.body, 200),
    link,
    jsonb_build_object('kind', 'mentioned', 'who', coalesce(who, ''), 'on', kind,
      'subject', coalesce(subject, ''), 'text', left(new.body, 200))
  from public.wedding_members m
  where m.wedding_id = new.wedding_id
    and m.user_id = any (new.mentions)
    and m.user_id <> new.author_id;

  return new;
end;
$$;

drop trigger if exists task_comments_mentions on public.task_comments;
create trigger task_comments_mentions after insert on public.task_comments
  for each row execute function public.comments_notify_mentions();
drop trigger if exists comments_mentions on public.comments;
create trigger comments_mentions after insert on public.comments
  for each row execute function public.comments_notify_mentions();
