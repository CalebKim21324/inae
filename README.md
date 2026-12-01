<p>
  <img src="src/app/icon.svg" width="64" alt="Inae logo: ㅇ ㅣ ㄴ" />
</p>

# Inae · 인애

A quiet, private place to keep your days.

**Live demo (sample data, no sign-in):** [inae-alpha.vercel.app/demo](https://inae-alpha.vercel.app/demo)

인애 (in-ae) is the Korean word for hesed: steadfast, loving-kindness (Hosea 6:6). Inae isn't a productivity app. It's a place to be yourself, keep what's on your mind, write about your days, and come back to them later, because time goes by fast.

The mark is 인 taken apart into ㅇ ㅣ ㄴ, with the rose ㅇ rising like the sun.

![Today: the sky at golden hour with the word of the day and a live clock](docs/screenshots/today-sky.jpg)

| Goals, values and the week | Today's page and what you're carrying |
| --- | --- |
| ![Working toward, Living by, and a week calendar grid](docs/screenshots/today-goals-week.jpg) | ![Today's page, saved verses and prayers](docs/screenshots/today-page-carrying.jpg) |

![The river: past journal pages and moments coming into focus as you scroll](docs/screenshots/today-river.jpg)

<p align="center">
  <img src="docs/screenshots/mobile-sky.jpg" width="30%" alt="Phone: the sky" />
  <img src="docs/screenshots/mobile-goals.jpg" width="30%" alt="Phone: goals" />
  <img src="docs/screenshots/mobile-day.jpg" width="30%" alt="Phone: your day" />
</p>

<sub>Screenshots from the <a href="https://inae-alpha.vercel.app/demo">demo</a>, which uses made-up data.</sub>

## Why I built it

In my last semester at Ohio State I noticed the days were starting to blur together. My journal lived in one app, my goals in another, verses in my notes, my schedule in Google Calendar, and photos nowhere in particular. I wanted one page I'd open every morning that holds all of it: what I'm working toward, what my day looks like, the word I'm carrying, and the moments I don't want to lose. I use it every day on my laptop and phone, and every feature here came from that daily use.

## Technical highlights

- **One page, one round trip.** Today is a React Server Component that loads goals, values, verses, prayers, journal pages, moments, chapters and a week of calendar events in a single parallel batch, then streams a client-side page whose motion is driven by scroll position (`motion` `useScroll`).
- **Security by default.** Supabase Auth (Google only, email allowlist) with JWTs verified locally in middleware (`getClaims`, no network hop per request); Postgres row-level security on every table; photos in a private bucket under per-user paths, served through short-lived signed URLs that are cached to avoid re-signing.
- **A sky at the real minute.** Sky colours are blended between 12 keyframes across the day, the sun follows an arc from sunrise to sunset, and the moon and stars come out at night, all rendered so the server's HTML and the browser agree (no hydration flash).
- **Calendar from a private iCal feed.** Parsed with `node-ical`, recurring events expanded, time-zone correct, laid out as a week grid with overlap lanes and a live "now" line; parsed feeds are cached in memory for 10 minutes.
- **Claude where it helps, never required.** Structured outputs (JSON Schema) for drawing moment scenes and for Korean spacing/spelling suggestions. Suggested edits are verified against the text, shown as a character-level diff, and only applied when you accept them. Every AI path has a non-AI fallback.
- **Korean as a first-class language.** IME-safe Enter handling (`isComposing`), `word-break: keep-all`, paired Hangul fonts, field metrics tall enough for Hangul, and `interactive-widget=resizes-content` so the phone keyboard never covers what you're typing.
- **Small operational details.** A daily Vercel cron keeps the free Supabase project from pausing; the NIV verse of the day is fetched with an hour of caching and a curated fallback; reduced-motion users get a still page.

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
