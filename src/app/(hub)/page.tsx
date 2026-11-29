/* eslint-disable @next/next/no-img-element -- private, signed URLs; next/image adds nothing here */

import { Suspense } from "react"
import Link from "next/link"
import { ArrowRight, CalendarDays, Feather, ImagePlus, Images, Waypoints } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { dayLine, daysBetween, greeting, isMorning, isoDay, longDate, promptFor, shiftDay, shortDate } from "@/lib/dates"
import { withPhotoUrls } from "@/lib/moments"
import type { Chapter, Moment } from "@/lib/types"
import InlineCapture from "@/components/inline-capture"
import PendingButton from "@/components/pending-button"
import MomentArtView from "@/components/moment-art"
import ValueSpotlight from "@/components/home/value-spotlight"
import WeekRibbon from "@/components/home/week-ribbon"
import { Card, Item, Stagger, Words } from "@/components/motion"
import CalendarBody, { CalendarSkeleton } from "./calendar-card"
import { createChapter, openToday } from "./actions"

export const dynamic = "force-dynamic"

const HORIZON_ORDER = ["week", "month", "season", "year"]

/** First line of a journal body, trimmed for previews. */
const excerpt = (body: string, n = 140) => {
  const line = body.split("\n").find((l) => l.trim())?.trim() ?? ""
  return line.length > n ? `${line.slice(0, n)}…` : line
}

/** A small section heading that spans the grid. */
const Section = ({ children }: { children: React.ReactNode }) => (
  <Item className="flex items-center gap-4 pt-4 lg:col-span-12">
    <p className="label shrink-0">{children}</p>
    <span className="h-px flex-1 bg-gradient-to-r from-line to-transparent" />
  </Item>
)

export default async function Today() {
  const supabase = await createClient()
  const today = isoDay()
  const morning = isMorning()
  const twoWeeksAgo = shiftDay(today, { days: -13 })
  const pastDays = [
    { day: shiftDay(today, { months: -1 }), label: "A month ago" },
    { day: shiftDay(today, { years: -1 }), label: "A year ago" },
    { day: shiftDay(today, { years: -2 }), label: "Two years ago" },
  ]
  const pastList = pastDays.map((p) => p.day)

  // Everything in one round trip to the database.
  const [chapterRes, todayRes, thoughtsRes, pastRes, pastMomentsRes, momentsRes, verseRes, valuesRes, goalsRes, ribbonEntriesRes, ribbonMomentsRes] =
    await Promise.all([
      supabase.from("chapters").select("*").is("ends_on", null).order("starts_on", { ascending: false }).limit(1),
      supabase.from("entries").select("id, title, body").eq("entry_date", today).order("created_at").limit(1),
      supabase.from("thoughts").select("id, body").eq("status", "inbox").order("created_at", { ascending: false }).limit(3),
      supabase.from("entries").select("id, title, body, entry_date").in("entry_date", pastList),
      supabase.from("moments").select("*").in("moment_date", pastList),
      supabase.from("moments").select("*").order("moment_date", { ascending: false }).order("created_at", { ascending: false }).limit(4),
      supabase.from("verses").select("reference, text").order("saved_on", { ascending: false }).limit(1),
      supabase.from("core_values").select("id, name, why").order("position"),
      supabase.from("goals").select("id, title, value_id, horizon").eq("status", "open"),
      supabase.from("entries").select("id, entry_date, mood, title, body").gte("entry_date", twoWeeksAgo),
      supabase.from("moments").select("id, moment_date").gte("moment_date", twoWeeksAgo),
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
  const values = valuesRes.data ?? []
  const goals = (goalsRes.data ?? []).sort((a, b) => HORIZON_ORDER.indexOf(a.horizon) - HORIZON_ORDER.indexOf(b.horizon))
  const ribbonEntries = (ribbonEntriesRes.data ?? []).filter((e) => e.title || e.body?.trim())
  const written = !!todayEntry && !!(todayEntry.title || todayEntry.body)
  const hasPast = pastEntries.length + pastMoments.length > 0
  const chapterDay = chapter ? daysBetween(chapter.starts_on, today) + 1 : 0

  const journalCard = (
    <Card key="journal" className="relative overflow-hidden lg:col-span-7">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-rose-soft blur-3xl" />
      <div className="relative p-6 md:p-7">
        <p className="label flex items-center gap-2">
          <Feather className="h-3.5 w-3.5 text-rose" /> Today&apos;s page
        </p>
        {written ? (
          <>
            <p className="mt-4 font-serif text-2xl text-ink md:text-3xl">{todayEntry.title || excerpt(todayEntry.body, 60)}</p>
            {todayEntry.title && todayEntry.body && <p className="mt-2 line-clamp-2 text-ink-soft">{excerpt(todayEntry.body, 220)}</p>}
          </>
        ) : (
          <p className="mt-4 max-w-xl font-serif text-2xl leading-snug text-ink-soft md:text-[1.85rem]">{promptFor(today)}</p>
        )}
        <form action={openToday} className="mt-6">
          <PendingButton className="press group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-soft hover:opacity-90">
            {written ? "Continue writing" : "Write"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </PendingButton>
        </form>
      </div>
    </Card>
  )

  const valueCard = (
    <Card key="value" lift={false} className="lg:col-span-7">
      <ValueSpotlight values={values} goals={goals} start={daysBetween("2026-01-01", today)} />
    </Card>
  )

  return (
    <Stagger className="grid gap-5 lg:grid-cols-12 lg:gap-6">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <Item className="flex flex-col gap-6 pb-2 lg:col-span-12 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="label">{longDate(today)}</p>
          <h1 className="mt-3 font-serif text-4xl text-ink md:text-6xl">
            <Words text={`${greeting()}.`} />
          </h1>
          <p className="mt-3 text-ink-soft">{dayLine()}</p>
        </div>

        {chapter ? (
          <Link href="/timeline" className="group flex items-center gap-4 rounded-2xl border border-line bg-surface/70 px-5 py-4 shadow-soft backdrop-blur transition-colors hover:border-rose/40 lg:max-w-sm">
            <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full bg-rose-soft text-rose">
              <span className="font-serif text-lg leading-none">{chapterDay}</span>
              <span className="mt-0.5 text-[8px] uppercase tracking-wider">day</span>
            </span>
            <span className="min-w-0">
              <span className="label block">The chapter you&apos;re in</span>
              <span className="mt-1 block truncate font-serif text-lg text-ink">{chapter.title}</span>
              <span className="block text-xs text-muted">since {shortDate(chapter.starts_on)}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-rose" />
          </Link>
        ) : (
          <form action={createChapter} className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-dashed border-rose/40 bg-rose-soft/30 p-4 text-sm lg:max-w-md">
            <span className="w-full text-xs text-muted">Name the season you&apos;re in</span>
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

      {/* ── The day: mornings lead with your value, later hours with your page ── */}
      {morning ? valueCard : journalCard}

      <Card className="lg:col-span-5 lg:row-span-2">
        <div className="p-6">
          <p className="label flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 text-sage" /> Your day
          </p>
          <Suspense fallback={<CalendarSkeleton />}>
            <CalendarBody today={today} />
          </Suspense>
        </div>
      </Card>

      {morning ? journalCard : valueCard}

      {/* ── Your story ───────────────────────────────────────────────────── */}
      <Section>Your story</Section>

      <Card lift={false} className="lg:col-span-12">
        <WeekRibbon today={today} entries={ribbonEntries} moments={ribbonMomentsRes.data ?? []} />
      </Card>

      <Card className="lg:col-span-7">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <p className="label flex items-center gap-2">
              <Images className="h-3.5 w-3.5 text-sage" /> Moments
            </p>
            <Link href="/moments" className="press inline-flex items-center gap-1.5 text-xs text-muted hover:text-rose">
              <ImagePlus className="h-3.5 w-3.5" /> Keep one
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-muted">A photo, or just a line. These are the days you&apos;ll want back.</p>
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
        </div>
      </Card>

      <Card className="lg:col-span-5">
        <div className="p-6">
          <p className="label flex items-center gap-2">
            <Waypoints className="h-3.5 w-3.5 text-rose" /> On this day
          </p>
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
        </div>
      </Card>

      {/* ── On your mind ─────────────────────────────────────────────────── */}
      <Section>On your mind</Section>

      <Card className="lg:col-span-7">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <p className="label flex items-center gap-2">
              <Feather className="h-3.5 w-3.5 text-rose" /> Lingering thoughts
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
        </div>
      </Card>

      <Card lift={false} className="flex items-center lg:col-span-5">
        <figure className="relative w-full p-7">
          <span aria-hidden className="absolute left-5 top-2 font-serif text-7xl leading-none text-rose/20">&ldquo;</span>
          <blockquote className="relative font-serif text-xl leading-relaxed text-ink-soft">{verse.text}</blockquote>
          <figcaption className="label mt-4">{verse.reference}</figcaption>
        </figure>
      </Card>
    </Stagger>
  )
}
