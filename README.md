<p>
  <img src="src/app/icon.svg" width="64" alt="Inae logo: ㅇ ㅣ ㄴ" />
</p>

# Inae · 인애

A quiet, private place to keep your days.

**Live:** [inae-alpha.vercel.app](https://inae-alpha.vercel.app) (sign-in limited to the owner)

인애 (in-ae) is the Korean word for hesed: steadfast, loving-kindness (Hosea 6:6). Inae isn't a productivity app. It's a place to be yourself, keep what's on your mind, write about your days, and come back to them later, because time goes by fast.

The mark is 인 taken apart into ㅇ ㅣ ㄴ, with the rose ㅇ rising like the sun.

## What's inside

- **Today** · a home that follows the time of day. A live clock (English or 한국어, tap to switch), your current chapter, the day as a sun's path across your Google Calendar, a value to hold, a journal prompt, your week, recent moments, On this day, what's on your mind, and today's verse and prayers.
  - Morning opens with the verse of the day and a value to start with.
  - Evening turns into a short reflection (what to keep, what to let go, what you're thankful for) that's added to today's journal page.
  - The sky behind everything shifts through dawn, day, golden hour and night.
- **Journal** · distraction-free writing with autosave and an optional mood, grouped by month.
- **Moments** · a line, with photos if you have them. Without a photo, Inae draws a small emoji scene from the words. Photos are resized in the browser and kept in a private bucket.
- **Timeline** · chapters (named seasons of life), journal pages and moments on one scrolling line.
- **Values** · what you live by (drag to order), and a few gentle intentions for this week, month, season or year. Mark them grown, or let them go.
- **Faith** · verses that held you (one rotates onto Today each day), prayers you're carrying and the ones that were answered, and a Bible reading log.
- **Thoughts** · two-second capture from anywhere (Ctrl/⌘K, or + on phone). Keep what matters; let the rest go.

Written for English and Korean side by side (Gowun Batang and Noto Sans KR are paired with the English fonts). Light, dark or system theme, gentle motion throughout, and none if your device asks for reduced motion. Works on a phone and installs to the home screen.

Coming next: a month in review, export, and whatever daily use shows is missing.

## Privacy

Single-user by design. Sign-in is Google-only and limited to an allowlist of emails, and every database row is protected by Postgres row-level security. No analytics.

AI is optional and used in one place: if `ANTHROPIC_API_KEY` is set, Claude draws the emoji scene for a moment without a photo, and only that moment's one-line caption is sent. Without a key, a built-in keyword picker does it on the server.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Supabase (Auth, Postgres, Storage) · node-ical · Vercel

## Run locally

```bash
npm install
cp .env.example .env.local   # Supabase URL + publishable key, allowed email; calendar, time zone and AI are optional
npm run dev                  # http://localhost:3000
```

- **Database:** in the Supabase SQL Editor, run each file in `supabase/migrations/` once, in order.
- **Google sign-in:** enable the Google provider in Supabase and add `http://localhost:3000/auth/callback` to its redirect URLs.
- **Keys:** only the publishable (anon) Supabase key is used. Never put the secret / service_role key in this app.

## Deploy

Hosted on Vercel, which redeploys on every push to `master`.

1. Import the repo in Vercel (the default Next.js settings are right) and add the variables from `.env.local`.
2. In Supabase → Authentication → URL Configuration, set the Site URL to the Vercel address and add `<address>/auth/callback` to the redirect URLs.
3. In Vercel → Settings → Functions, pick the region closest to the Supabase project. It makes every page faster.

A daily Vercel cron (`vercel.json`) calls `/api/keep-alive` so the free Supabase project never pauses from a quiet week. Set `CRON_SECRET` in Vercel to keep anyone else from calling it.
