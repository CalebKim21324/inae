/* eslint-disable @next/next/no-img-element -- private, signed URLs; next/image adds nothing here */

import Link from "next/link"
import { ArrowRight, CalendarDays, Feather, ImagePlus, Images } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { calendarConfigured, formatDay, formatTime, getEvents, type CalendarEvent } from "@/lib/calendar"
import { daysBetween, greeting, isoDay, longDate, promptFor, shiftDay, shortDate, zonedStart } from "@/lib/dates"
import { withPhotoUrls } from "@/lib/moments"
import type { Chapter, Moment } from "@/lib/types"
import InlineCapture from "@/components/inline-capture"
import MomentArtView from "@/components/moment-art"
import { Card, Item, Stagger, Words } from "@/components/motion"
import { createChapter, openToday } from "./actions"

export const dynamic = "force-dynamic"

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
  const pastList = pastDays.map((p) => p.day)

  const [chapterRes, todayRes, thoughtsRes, pastRes, pastMomentsRes, momentsRes, verseRes, events] = await Promise.all([
    supabase.from("chapters").select("*").is("ends_on", null).order("starts_on", { ascending: false }).limit(1),
    supabase.from("entries").select("id, title, body").eq("entry_date", today).order("created_at").limit(1),
    supabase.from("thoughts").select("id, body").eq("status", "inbox").order("created_at", { ascending: false }).limit(3),
    supabase.from("entries").select("id, title, body, entry_date").in("entry_date", pastList),
    supabase.from("moments").select("*").in("moment_date", pastList),
    supabase.from("moments").select("*").order("moment_date", { ascending: false }).order("created_at", { ascending: false }).limit(4),
    supabase.from("verses").select("reference, text").order("saved_on", { ascending: false }).limit(1),
    calendarConfigured ? getEvents(zonedStart(today), zonedStart(shiftDay(today, { days: 4 }))) : Promise.resolve([] as CalendarEvent[]),
  ])

  const chapter = (chapterRes.data?.[0] as Chapter | undefined) ?? null
  const todayEntry = todayRes.data?.[0]
  const thoughts = thoughtsRes.data ?? []
  const pastEntries = pastRes.data ?? []
  const [recent, pastMoments] = await Promise.all([
    withPhotoUrls(supabase, (momentsRes.data ?? []) as Moment[], true),
    withPhotoUrls(supabase, (pastMomentsRes.data ?? []) as Moment[], true),
  ])
  const verse = verseRes.data?.[0] ?? {
    reference: "Hosea 6:6 · ESV",
    text: "For I desire steadfast love and not sacrifice, the knowledge of God rather than burnt offerings.",
  }

  const now = new Date().toISOString()
  const tomorrowStart = zonedStart(shiftDay(today, { days: 1 })).toISOString()
  const todaysEvents = events.filter((e) => e.start < tomorrowStart)
  const upcoming = events.filter((e) => e.start >= tomorrowStart).slice(0, 4)
  const nextId = todaysEvents.find((e) => !e.allDay && e.end > now)?.id
  const written = !!todayEntry && !!(todayEntry.title || todayEntry.body)
  const hasPast = pastEntries.length + pastMoments.length > 0

  return (
    <Stagger className="space-y-6">
      {/* greeting */}
      <Item>
        <p className="label">{longDate(today)}</p>
        <h1 className="mt-3 font-serif text-4xl text-ink md:text-5xl">
          <Words text={`${greeting()}.`} />
        </h1>
        {chapter ? (
          <Link href="/timeline" className="group mt-3 inline-flex items-center gap-1.5 text-sm text-ink-soft">
            <span className="text-rose">{chapter.title}</span>
            <span className="text-muted">· day {daysBetween(chapter.starts_on, today) + 1}</span>
            <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-muted opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
          </Link>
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
            <button className="press rounded-lg bg-ink px-3 py-1.5 text-paper">Begin</button>
          </form>
        )}
      </Item>

      {/* today's page */}
      <Card className="relative overflow-hidden p-6 md:p-7">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-rose-soft blur-3xl" />
        <p className="label relative">Today&apos;s page</p>
        {written ? (
          <div className="relative">
            <p className="mt-4 font-serif text-2xl text-ink">{todayEntry.title || excerpt(todayEntry.body, 60)}</p>
            {todayEntry.title && todayEntry.body && <p className="mt-1 text-ink-soft">{excerpt(todayEntry.body)}</p>}
          </div>
        ) : (
          <p className="relative mt-4 font-serif text-2xl leading-snug text-ink-soft md:text-[1.7rem]">{promptFor(today)}</p>
        )}
        <form action={openToday} className="relative mt-6">
          <button className="press group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-soft hover:opacity-90">
            {written ? "Continue" : "Write"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </form>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* calendar */}
        <Card className="p-6">
          <p className="label flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 text-sage" /> Today
          </p>
          {!calendarConfigured ? (
            <p className="mt-4 text-sm text-muted">Connect your Google Calendar to see your day here.</p>
          ) : todaysEvents.length === 0 ? (
            <p className="mt-4 font-serif text-lg text-ink-soft">Nothing scheduled. An open day.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {todaysEvents.map((e) => {
                const past = !e.allDay && e.end <= now
                const next = e.id === nextId
                return (
                  <li key={e.id} className={`flex items-center gap-3 text-sm transition-opacity ${past ? "opacity-45" : ""}`}>
                    <span className="w-16 shrink-0 font-mono text-xs text-muted">{e.allDay ? "All day" : formatTime(e.start)}</span>
                    {next && (
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                      </span>
                    )}
                    <span className={`min-w-0 truncate ${next ? "font-medium text-ink" : "text-ink"}`}>{e.title}</span>
                  </li>
                )
              })}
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
        </Card>

        {/* thoughts */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="label flex items-center gap-2">
              <Feather className="h-3.5 w-3.5 text-rose" /> On your mind
            </p>
            <Link href="/thoughts" className="text-xs text-muted transition-colors hover:text-rose">
              All →
            </Link>
          </div>
          <div className="mt-4">
            <InlineCapture />
          </div>
          {thoughts.length > 0 && (
            <ul className="mt-4 space-y-2">
              {thoughts.map((t) => (
                <li key={t.id} className="line-clamp-2 border-l-2 border-line pl-3 text-sm text-ink-soft">
                  {t.body}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* moments */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <p className="label flex items-center gap-2">
            <Images className="h-3.5 w-3.5 text-sage" /> Moments
          </p>
          <Link href="/moments" className="press inline-flex items-center gap-1.5 text-xs text-muted hover:text-rose">
            <ImagePlus className="h-3.5 w-3.5" /> Keep one
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="mt-4 text-sm text-muted">A photo and a line is all it takes. These are the days you&apos;ll want back.</p>
        ) : (
          <div className="mt-4 grid grid-cols-4 gap-2">
            {recent.map((m) => (
              <Link key={m.id} href={`/moments?m=${m.id}`} className="group relative aspect-square overflow-hidden rounded-xl bg-raised" title={m.caption ?? ""}>
                {m.photos[0] ? (
                  <img src={m.photos[0].url} alt={m.caption ?? ""} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                ) : m.art ? (
                  <MomentArtView art={m.art} seed={m.id} className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-110" />
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* on this day */}
      <Card className="p-6">
        <p className="label">On this day</p>
        {!hasPast ? (
          <p className="mt-4 text-sm text-muted">Nothing here yet. In a month, today will be waiting for you.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {pastDays.flatMap((p) => [
              ...pastMoments
                .filter((m) => m.moment_date === p.day)
                .map((m) => (
                  <li key={m.id}>
                    <Link href={`/moments?m=${m.id}`} className="group flex items-center gap-4">
                      {m.photos[0] ? (
                        <img src={m.photos[0].url} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      ) : m.art ? (
                        <MomentArtView art={m.art} seed={m.id} still className="h-14 w-14 shrink-0 rounded-xl" />
                      ) : null}
                      <span>
                        <span className="block text-xs text-rose">
                          {p.label} · {shortDate(m.moment_date)}
                        </span>
                        <span className="mt-1 block font-serif text-lg text-ink group-hover:text-rose">{m.caption || "A moment"}</span>
                      </span>
                    </Link>
                  </li>
                )),
              ...pastEntries
                .filter((e) => e.entry_date === p.day)
                .map((e) => (
                  <li key={e.id}>
                    <Link href={`/journal/${e.id}`} className="group block">
                      <p className="text-xs text-rose">
                        {p.label} · {shortDate(e.entry_date)}
                      </p>
                      <p className="mt-1 font-serif text-lg text-ink group-hover:text-rose">{e.title || excerpt(e.body, 70)}</p>
                    </Link>
                  </li>
                )),
            ])}
          </ul>
        )}
      </Card>

      {/* verse */}
      <Item>
        <figure className="px-2 pt-6 text-center">
          <span aria-hidden className="mx-auto mb-4 block h-px w-10 bg-rose/40" />
          <blockquote className="font-serif text-lg leading-relaxed text-ink-soft">&ldquo;{verse.text}&rdquo;</blockquote>
          <figcaption className="label mt-3">{verse.reference}</figcaption>
        </figure>
      </Item>
    </Stagger>
  )
}
