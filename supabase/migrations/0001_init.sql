-- Inae (인애) — initial schema.
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
--
-- Every table belongs to one user (user_id defaults to the signed-in user) and
-- is protected by row-level security: you can only ever see or change your own
-- rows, even with the public anon key.

-- ── Chapters: named seasons of life ("Senior Year · Fall 2026") ─────────────
create table public.chapters (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  title       text not null,
  subtitle    text,
  starts_on   date not null,
  ends_on     date,                       -- null = the chapter you're living now
  created_at  timestamptz not null default now()
);

-- ── Journal entries (long-form, markdown) ──────────────────────────────────
create table public.entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  chapter_id  uuid references public.chapters on delete set null,
  entry_date  date not null default current_date,
  title       text,
  body        text not null default '',
  mood        smallint check (mood between 1 and 5),
  prompt      text,                       -- the prompt it answered, if any
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── Thoughts: two-second capture, sorted later ─────────────────────────────
create table public.thoughts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  body        text not null,
  status      text not null default 'inbox' check (status in ('inbox', 'kept', 'archived')),
  created_at  timestamptz not null default now()
);

-- ── Moments: a photo or two and a line, the easy way to save a day ─────────
create table public.moments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  chapter_id  uuid references public.chapters on delete set null,
  moment_date date not null default current_date,
  caption     text,
  photo_paths text[] not null default '{}',   -- paths in the private "moments" storage bucket
  created_at  timestamptz not null default now()
);

-- ── Values (named core_values: "values" is an SQL keyword) ────────────────
create table public.core_values (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  why         text,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

-- ── Goals: gentle intentions, each tied back to a value ────────────────────
create table public.goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  value_id    uuid references public.core_values on delete set null,
  title       text not null,
  horizon     text not null default 'season' check (horizon in ('year', 'season', 'month', 'week')),
  status      text not null default 'open' check (status in ('open', 'done', 'let_go')),
  note        text,
  due_on      date,
  created_at  timestamptz not null default now()
);

-- ── Faith ──────────────────────────────────────────────────────────────────
create table public.readings (           -- Bible reading log
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  passage     text not null,              -- e.g. "1 Samuel 17"
  read_on     date not null default current_date,
  note        text,
  created_at  timestamptz not null default now()
);

create table public.verses (             -- verses that meant something
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  reference   text not null,              -- e.g. "Hosea 6:6"
  text        text,
  note        text,
  saved_on    date not null default current_date,
  created_at  timestamptz not null default now()
);

create table public.prayers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  body        text not null,
  prayed_on   date not null default current_date,
  answered_on date,
  answer_note text,
  created_at  timestamptz not null default now()
);

-- ── Indexes for "by date" views (Today, Timeline, On this day) ─────────────
create index entries_user_date  on public.entries  (user_id, entry_date desc);
create index moments_user_date  on public.moments  (user_id, moment_date desc);
create index thoughts_user_time on public.thoughts (user_id, created_at desc);
create index readings_user_date on public.readings (user_id, read_on desc);

-- ── Keep entries.updated_at fresh ──────────────────────────────────────────
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger entries_touch before update on public.entries
  for each row execute function public.touch_updated_at();

-- ── Row-level security: own rows only ──────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['chapters','entries','thoughts','moments','core_values','goals','readings','verses','prayers']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t
    );
  end loop;
end $$;

-- ── Private photo storage for Moments: each user writes under their own folder ─
insert into storage.buckets (id, name, public) values ('moments', 'moments', false)
on conflict (id) do nothing;

create policy "own moment photos" on storage.objects for all to authenticated
  using (bucket_id = 'moments' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'moments' and (storage.foldername(name))[1] = auth.uid()::text);
