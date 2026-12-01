<p>
  <img src="src/app/icon.svg" width="64" alt="Inae logo: ㅇ ㅣ ㄴ" />
</p>

# Inae · 인애

A quiet, private place to keep your days.

**Live:** [inae-alpha.vercel.app](https://inae-alpha.vercel.app) (sign-in limited to the owner)

인애 (in-ae) is the Korean word for hesed: steadfast, loving-kindness (Hosea 6:6). Inae isn't a productivity app. It's a place to be yourself, keep what's on your mind, write about your days, and come back to them later, because time goes by fast.

The mark is 인 taken apart into ㅇ ㅣ ㄴ, with the rose ㅇ rising like the sun.

## What's inside

- **Today** · one page with everything that matters, top to bottom.
  - A full-screen sky at the real minute (the sun where it actually is, the moon and stars at night) with your greeting, a live clock (English or 한국어), and the word of the day in the NIV.
  - Then a river runs down the page, stopping at: **Working toward** (long-term goals with why they matter, the next step and a countdown) and **Living by** (your values); **Your day** (a week of Google Calendar as a grid, with a live "now" line); **Today's page**; **Carrying** (verses that held you, what you're praying for, with your goals prayed for automatically, and what's on your mind); and **On this day**.
  - Below, the river flows back through your journal pages, moments (as polaroids) and chapters, each coming into focus as you reach it.
  - In the evening, a short reflection (keep, let go, thankful for) is added to today's journal page.
- **Journal** · distraction-free writing with autosave and an optional mood, grouped by month. One tap suggests Korean spacing (띄어쓰기) and spelling fixes to review and apply.
- **Moments** · a line, with photos if you have them. Without a photo, Inae draws a small emoji scene from the words. Photos are resized in the browser and kept in a private bucket.
- **Timeline** · chapters (named seasons of life), journal pages and moments on one scrolling line.
- **Goals & values** · the big things you're working toward (a job, a home, a rhythm, a person), each with why it matters, the next step and a target month; the values underneath them (drag to order); and small intentions along the way.
- **Faith** · the NIV word of the day, verses that held you (one comes forward on Today each day), and prayers you're carrying and the ones that were answered.
- **Thoughts** · two-second capture from anywhere (Ctrl/⌘K, or + on phone). Keep what matters; let the rest go.

Written for English and Korean side by side (Gowun Batang and Noto Sans KR are paired with the English fonts). Light, dark or system theme, gentle motion throughout, and none if your device asks for reduced motion. No sidebar: one floating menu on every page. Works on a phone and installs to the home screen.

Coming next: a month in review, export, and whatever daily use shows is missing.

## Privacy

Single-user by design. Sign-in is Google-only and limited to an allowlist of emails, and every database row is protected by Postgres row-level security. No analytics. The only outside request is Bible Gateway's public NIV verse of the day (nothing about you is sent).

AI is optional and only used with `ANTHROPIC_API_KEY` set:
- Claude draws the emoji scene for a moment without a photo. Only that moment's one-line caption is sent; without a key, a built-in keyword picker does it on the server.
- In the journal, the 띄어쓰기 button sends that page to Claude to suggest Korean spacing and spelling fixes. It only runs when you press it, and nothing changes until you apply the fixes.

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
