# Inae · 인애

A quiet, private place to keep your days.

*인애 (in-ae)* is the Korean word for *hesed*: steadfast, loving-kindness. Inae isn't a productivity app. It's a place to be yourself, keep what's on your mind, write about your days, and come back to them later, because time goes by fast.

## What's inside

- **Today** · the date, your current chapter of life, a gentle journal prompt, your Google Calendar, what's on your mind, and *On this day*: what you wrote a month and a year ago.
- **Journal** · distraction-free writing with autosave, an optional mood, grouped by month.
- **Moments** · a photo (or a few) and a line. Resized in the browser, stored in a private bucket, opened in a swipeable lightbox.
- **Timeline** · chapters (named seasons of life), journal pages and moments on one scrolling line.
- **Values** · name what you live by (drag to order), and hold a few gentle intentions for this week, month, season or year. Mark them grown, or let them go.
- **Thoughts** · two-second capture from anywhere (Ctrl/⌘K, or + on phone). Keep what matters; let the rest go.

Light, dark or system theme, with gentle motion throughout (and none if your device asks for reduced motion).

Coming next: Faith (verses, prayers, a reading log) and a month in review.

## Privacy

Single-user by design. Sign-in is Google-only, limited to an allowlist of emails, and every database row is protected by Postgres row-level security. No AI and no analytics.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Supabase (Auth, Postgres, Storage) · node-ical

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + publishable key, allowed email, optional calendar
npm run dev
```

Database: run `supabase/migrations/0001_init.sql` once in the Supabase SQL Editor.
Google sign-in: enable the Google provider in Supabase and add `http://localhost:3000/auth/callback` to its redirect URLs.
