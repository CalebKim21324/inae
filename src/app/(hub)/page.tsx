import Link from "next/link"
import { ArrowRight, CalendarDays, Feather } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { calendarConfigured, formatDay, formatTime, getEvents, type CalendarEvent } from "@/lib/calendar"
import { daysBetween, greeting, isoDay, longDate, promptFor, shiftDay, shortDate, zonedStart } from "@/lib/dates"
import type { Chapter } from "@/lib/types"
import InlineCapture from "@/components/inline-capture"
import { createChapter, openToday } from "./actions"

export const dynamic = "force-dynamic"

const label = "font-mono text-[10px] uppercase tracking-[0.2em] text-muted"
const card = "rounded-2xl border border-line bg-surface p-6"

/** First line of a journal body, trimmed for previews. */
const excerpt = (body: string, n = 140) => {
  const line = body.split("\n").find((l) => l.trim())?.trim() ?? ""
  return line.length > n ? `${line.slice(0, n)}…` : line
}

export default async function Today() {
  const supabase = await createClient()
  const today = isoDay()
  const pastDays = [
    { day: shiftDay(today, { months: -1 }), label: "A month ago" },
    { day: shiftDay(today, { years: -1 }), label: "A year ago" },
    { day: shiftDay(today, { years: -2 }), label: "Two years ago" },
  ]

  const [chapterRes, todayRes, thoughtsRes, pastRes, verseRes, events] = await Promise.all([
    supabase.from("chapters").select("*").is("ends_on", null).order("starts_on", { ascending: false }).limit(1),
    supabase.from("entries").select("id, title, body").eq("entry_date", today).order("created_at").limit(1),
    supabase.from("thoughts").select("id, body").eq("status", "inbox").order("created_at", { ascending: false }).limit(3),
    supabase.from("entries").select("id, title, body, entry_date").in("entry_date", pastDays.map((p) => p.day)),
    supabase.from("verses").select("reference, text").order("saved_on", { ascending: false }).limit(1),
    calendarConfigured ? getEvents(zonedStart(today), zonedStart(shiftDay(today, { days: 4 }))) : Promise.resolve([] as CalendarEvent[]),
  ])

  const chapter = (chapterRes.data?.[0] as Chapter | undefined) ?? null
  const todayEntry = todayRes.data?.[0]
  const thoughts = thoughtsRes.data ?? []
  const past = pastRes.data ?? []
  const verse = verseRes.data?.[0] ?? {
    reference: "Hosea 6:6 · ESV",
    text: "For I desire steadfast love and not sacrifice, the knowledge of God rather than burnt offerings.",
  }

  const tomorrowStart = zonedStart(shiftDay(today, { days: 1 })).toISOString()
  const todaysEvents = events.filter((e) => e.start < tomorrowStart)
  const upcoming = events.filter((e) => e.start >= tomorrowStart).slice(0, 4)

  return (
    <div className="space-y-6">
      {/* greeting */}
      <header className="rise">
        <p className={label}>{longDate(today)}</p>
        <h1 className="mt-3 font-serif text-4xl text-ink md:text-5xl">{greeting()}.</h1>
        {chapter ? (
          <p className="mt-3 text-sm text-ink-soft">
            <span className="text-rose">{chapter.title}</span>
            <span className="text-muted"> · day {daysBetween(chapter.starts_on, today) + 1}</span>
          </p>
        ) : (
          <form action={createChapter} className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Name the season you&apos;re in:</span>
            <input
              name="title"
              required
              placeholder="Senior Year · Fall 2026"
              className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-ink outline-none placeholder:text-muted focus:border-rose"
            />
            <input type="hidden" name="starts_on" value={today} />
            <button className="rounded-lg bg-ink px-3 py-1.5 text-paper">Begin</button>
          </form>
        )}
      </header>

      {/* today's page */}
      <section className={`${card} rise`}>
        <p className={label}>Today&apos;s page</p>
        {todayEntry && (todayEntry.title || todayEntry.body) ? (
          <>
            <p className="mt-4 font-serif text-xl text-ink">{todayEntry.title || excerpt(todayEntry.body, 60)}</p>
            {todayEntry.title && todayEntry.body && <p className="mt-1 text-ink-soft">{excerpt(todayEntry.body)}</p>}
          </>
        ) : (
          <p className="mt-4 font-serif text-2xl italic leading-snug text-ink-soft">{promptFor(today)}</p>
        )}
        <form action={openToday} className="mt-6">
          <button className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90">
            {todayEntry && (todayEntry.title || todayEntry.body) ? "Continue" : "Write"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </form>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* calendar */}
        <section className={`${card} rise`}>
          <p className={`${label} flex items-center gap-2`}>
            <CalendarDays className="h-3.5 w-3.5" /> Today
          </p>
          {!calendarConfigured ? (
            <p className="mt-4 text-sm text-muted">Connect your Google Calendar to see your day here.</p>
          ) : todaysEvents.length === 0 ? (
            <p className="mt-4 font-serif text-lg italic text-ink-soft">Nothing scheduled. An open day.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {todaysEvents.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className="w-16 shrink-0 font-mono text-xs text-muted">{e.allDay ? "All day" : formatTime(e.start)}</span>
                  <span className="text-ink">{e.title}</span>
                </li>
              ))}
            </ul>
          )}
          {upcoming.length > 0 && (
            <ul className="mt-5 space-y-2 border-t border-line pt-4">
              {upcoming.map((e) => (
                <li key={e.id} className="flex gap-3 text-xs text-muted">
                  <span className="w-16 shrink-0">{formatDay(e.start)}</span>
                  <span className="truncate text-ink-soft">{e.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* thoughts */}
        <section className={`${card} rise`}>
          <div className="flex items-center justify-between">
            <p className={`${label} flex items-center gap-2`}>
              <Feather className="h-3.5 w-3.5" /> On your mind
            </p>
            <Link href="/thoughts" className="text-xs text-muted hover:text-ink">
              All →
            </Link>
          </div>
          <div className="mt-4">
            <InlineCapture />
          </div>
          {thoughts.length > 0 && (
            <ul className="mt-4 space-y-2">
              {thoughts.map((t) => (
                <li key={t.id} className="line-clamp-2 text-sm text-ink-soft">
                  {t.body}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* on this day */}
      <section className={`${card} rise`}>
        <p className={label}>On this day</p>
        {past.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Nothing here yet. In a month, today will be waiting for you.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {pastDays.flatMap((p) =>
              past
                .filter((e) => e.entry_date === p.day)
                .map((e) => (
                  <li key={e.id}>
                    <Link href={`/journal/${e.id}`} className="group block">
                      <p className="text-xs text-rose">
                        {p.label} · {shortDate(e.entry_date)}
                      </p>
                      <p className="mt-1 font-serif text-lg text-ink group-hover:underline">{e.title || excerpt(e.body, 70)}</p>
                    </Link>
                  </li>
                )),
            )}
          </ul>
        )}
      </section>

      {/* verse */}
      <figure className="rise px-2 pt-6 text-center">
        <blockquote className="font-serif text-lg italic leading-relaxed text-ink-soft">&ldquo;{verse.text}&rdquo;</blockquote>
        <figcaption className={`${label} mt-3`}>{verse.reference}</figcaption>
      </figure>
    </div>
  )
}
