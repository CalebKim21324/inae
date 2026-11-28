# Inae · 인애

A quiet, private place to keep your days.

*인애 (in-ae)* is the Korean word for *hesed*: steadfast, loving-kindness. Inae isn't a productivity app. It's a place to be yourself, keep what's on your mind, write about your days, and come back to them later, because time goes by fast.

## What's inside

- **Today** · the date, your current chapter of life, a gentle journal prompt, your Google Calendar, what's on your mind, and *On this day*: what you wrote a month and a year ago.
- **Journal** · distraction-free writing with autosave, an optional mood, grouped by month.
- **Thoughts** · two-second capture from anywhere (Ctrl/⌘K, or + on phone). Keep what matters; let the rest go.

Coming next: Moments (photos with a line), Chapters and a Timeline, Values & Goals, and Faith.

## Privacy

Single-user by design. Sign-in is Google-only, limited to an allowlist of emails, and every database row is protected by Postgres row-level security. No AI and no analytics.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Auth, Postgres, Storage) · node-ical

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + publishable key, allowed email, optional calendar
npm run dev
```

Database: run `supabase/migrations/0001_init.sql` once in the Supabase SQL Editor.
Google sign-in: enable the Google provider in Supabase and add `http://localhost:3000/auth/callback` to its redirect URLs.
