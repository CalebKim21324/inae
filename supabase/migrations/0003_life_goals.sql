-- Long-term goals ("life" horizon): the things you're working toward over years, not weeks.
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
alter table public.goals drop constraint if exists goals_horizon_check;
alter table public.goals add constraint goals_horizon_check check (horizon in ('life', 'year', 'season', 'month', 'week'));

-- The one next step that moves a goal forward (shown under it on Today).
-- Goals already have `note` (used as "why it matters") and `due_on` (a target date).
alter table public.goals add column if not exists next_step text;
