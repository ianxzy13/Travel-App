-- =============================================================
-- Vow: the couple's reminder page for guests who haven't replied
-- (picture, title, message, closing words, translations).
-- Safe to run more than once.
-- =============================================================

create table if not exists public.wedding_reminders (
  wedding_id uuid primary key references public.weddings (id) on delete cascade,
  image_path text check (char_length(image_path) <= 300),
  title text check (char_length(title) <= 120),
  message text check (char_length(message) <= 4000),
  closing text check (char_length(closing) <= 300),
  -- { "sl": { "title": "…", "message": "…", "closing": "…" } }
  translations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists wedding_reminders_updated_at on public.wedding_reminders;
create trigger wedding_reminders_updated_at before update on public.wedding_reminders
  for each row execute function public.set_updated_at();

-- Everyone in the wedding can read; owner, editor and parent can change.
alter table public.wedding_reminders enable row level security;
drop policy if exists "wedding_reminders_select" on public.wedding_reminders;
create policy "wedding_reminders_select" on public.wedding_reminders for select to authenticated
  using (public.is_wedding_member(wedding_id));
drop policy if exists "wedding_reminders_insert" on public.wedding_reminders;
create policy "wedding_reminders_insert" on public.wedding_reminders for insert to authenticated
  with check (public.can_edit_wedding(wedding_id));
drop policy if exists "wedding_reminders_update" on public.wedding_reminders;
create policy "wedding_reminders_update" on public.wedding_reminders for update to authenticated
  using (public.can_edit_wedding(wedding_id))
  with check (public.can_edit_wedding(wedding_id));

-- What a guest's reminder page needs, by household code or by wedding address.
-- `website`: the couple's website is live without a password, so replies go there.
create or replace function public.get_reminder(p_code text default null, p_slug text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'image_path', r.image_path,
    'title', r.title,
    'message', r.message,
    'closing', r.closing,
    'translations', coalesce(r.translations, '{}'::jsonb),
    'website',
      exists (select 1 from public.website_settings s where s.wedding_id = w.id and s.published)
      and not exists (select 1 from public.website_secrets p where p.wedding_id = w.id)
  )
  from public.weddings w
  left join public.wedding_reminders r on r.wedding_id = w.id
  where case
    when p_code is not null then
      w.id = (select h.wedding_id from public.households h where h.rsvp_code = upper(trim(p_code)))
    else w.slug = p_slug
  end;
$$;

revoke execute on function public.get_reminder(text, text) from public;
grant execute on function public.get_reminder(text, text) to anon, authenticated;
