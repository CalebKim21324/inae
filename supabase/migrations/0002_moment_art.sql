-- Little cartoon scenes for moments without photos (emoji + palette, a few bytes of JSON).
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
alter table public.moments add column if not exists art jsonb;
