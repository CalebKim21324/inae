/* eslint-disable @next/next/no-img-element -- private, signed URLs; next/image adds nothing here */

import type { Metadata } from "next"
import Link from "next/link"

import { createClient } from "@/lib/supabase/server"
import { withPhotoUrls } from "@/lib/moments"
import { daysBetween, isoDay, shortDate } from "@/lib/dates"
import { MOOD_COLORS, MOODS, type Chapter, type Entry, type Moment, type MomentView } from "@/lib/types"
import { InView, Item, Stagger } from "@/components/motion"
import MomentArtView from "@/components/moment-art"
import Chapters from "./chapters"

export const metadata: Metadata = { title: "Timeline" }
export const dynamic = "force-dynamic"

type Row =
  | { kind: "chapter"; day: string; chapter: Chapter }
  | { kind: "entry"; day: string; entry: Pick<Entry, "id" | "entry_date" | "title" | "body" | "mood"> }
  | { kind: "moment"; day: string; moment: MomentView }

const monthOf = (day: string) => {
  const [y, m] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))
}
const excerpt = (body: string, n = 160) => {
  const line = body.split("\n").find((l) => l.trim())?.trim() ?? ""
  return line.length > n ? `${line.slice(0, n)}…` : line
}

export default async function TimelinePage() {
  const supabase = await createClient()
  const today = isoDay()
  const [chaptersRes, entriesRes, momentsRes] = await Promise.all([
    supabase.from("chapters").select("*").order("starts_on", { ascending: false }),
    supabase.from("entries").select("id, entry_date, title, body, mood").order("entry_date", { ascending: false }),
    supabase.from("moments").select("*").order("moment_date", { ascending: false }),
  ])
  const chapters = (chaptersRes.data ?? []) as Chapter[]
  const entries = ((entriesRes.data ?? []) as Pick<Entry, "id" | "entry_date" | "title" | "body" | "mood">[]).filter(
    (e) => e.title || e.body.trim(),
  )
  const moments = await withPhotoUrls(supabase, (momentsRes.data ?? []) as Moment[], true)

  // One line through time: newest first; a chapter marker sits after (below) its first day.
  const rows: Row[] = [
    ...chapters.map((c) => ({ kind: "chapter" as const, day: c.starts_on, chapter: c })),
    ...entries.map((e) => ({ kind: "entry" as const, day: e.entry_date, entry: e })),
    ...moments.map((m) => ({ kind: "moment" as const, day: m.moment_date, moment: m })),
  ].sort((a, b) => (a.day === b.day ? (a.kind === "chapter" ? 1 : b.kind === "chapter" ? -1 : 0) : a.day < b.day ? 1 : -1))

  const months = new Map<string, Row[]>()
  for (const r of rows) months.set(monthOf(r.day), [...(months.get(monthOf(r.day)) ?? []), r])

  return (
    <Stagger className="mx-auto max-w-3xl">
      <Item>
        <p className="label">Your story so far</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Timeline</h1>
        <p className="mt-2 text-sm text-ink-soft">Seasons, pages and moments on one line. Scroll back through it whenever you miss a time.</p>
      </Item>

      <Item className="mt-8">
        <Chapters chapters={chapters} today={today} />
      </Item>

      {rows.length === 0 ? (
        <Item>
          <p className="mt-14 text-center font-serif text-xl text-ink-soft">Write a page or keep a moment, and your timeline begins.</p>
        </Item>
      ) : (
        <Item className="relative mt-12">
          {/* the line */}
          <div aria-hidden className="absolute bottom-0 left-[7px] top-2 w-px bg-gradient-to-b from-rose/50 via-line to-transparent" />
          <div className="space-y-12">
            {[...months.entries()].map(([month, list]) => (
              <section key={month}>
                <h2 className="label sticky top-14 z-10 -ml-1 inline-block rounded-full bg-paper/85 px-2 py-1 text-rose backdrop-blur md:top-3">{month}</h2>
                <ol className="mt-4 space-y-5">
                  {list.map((r) => (
                    <li key={`${r.kind}-${r.kind === "chapter" ? r.chapter.id : r.kind === "entry" ? r.entry.id : r.moment.id}`} className="relative pl-8">
                      <InView>
                        <Dot kind={r.kind} />
                        {r.kind === "chapter" ? (
                          <ChapterMark chapter={r.chapter} today={today} />
                        ) : r.kind === "entry" ? (
                          <Link href={`/journal/${r.entry.id}`} className="group block">
                            <p className="flex items-center gap-2 text-[11px] text-muted">
                              {shortDate(r.entry.entry_date)}
                              {r.entry.mood && (
                                <span className="inline-flex items-center gap-1">
                                  · <span className="h-1.5 w-1.5 rounded-full" style={{ background: MOOD_COLORS[r.entry.mood - 1] }} />
                                  {MOODS[r.entry.mood - 1]}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 font-serif text-lg text-ink transition-colors group-hover:text-rose">{r.entry.title || excerpt(r.entry.body, 70)}</p>
                            {r.entry.title && r.entry.body.trim() && <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{excerpt(r.entry.body)}</p>}
                          </Link>
                        ) : (
                          <Link href={`/moments?m=${r.moment.id}`} className="group block">
                            <p className="text-[11px] text-muted">{shortDate(r.moment.moment_date)} · moment</p>
                            {!r.moment.photos[0] && r.moment.art && (
                              <div className="mt-2 w-full max-w-xs overflow-hidden rounded-2xl border border-line shadow-soft">
                                <MomentArtView art={r.moment.art} seed={r.moment.id} className="aspect-[4/3] w-full" />
                              </div>
                            )}
                            {r.moment.photos[0] && (
                              <div className="mt-2 overflow-hidden rounded-2xl border border-line shadow-soft">
                                <img
                                  src={r.moment.photos[0].url}
                                  alt={r.moment.caption ?? ""}
                                  loading="lazy"
                                  className="max-h-72 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                                />
                              </div>
                            )}
                            {r.moment.caption && <p className="mt-2 font-serif text-lg text-ink transition-colors group-hover:text-rose">{r.moment.caption}</p>}
                          </Link>
                        )}
                      </InView>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </Item>
      )}
    </Stagger>
  )
}

function Dot({ kind }: { kind: Row["kind"] }) {
  if (kind === "chapter")
    return <span aria-hidden className="absolute left-0 top-1.5 h-[15px] w-[15px] rounded-full border-2 border-rose bg-paper ring-4 ring-rose-soft" />
  return <span aria-hidden className={`absolute left-[4px] top-2 h-[7px] w-[7px] rounded-full ${kind === "moment" ? "bg-sage" : "bg-muted/60"}`} />
}

function ChapterMark({ chapter, today }: { chapter: Chapter; today: string }) {
  const end = chapter.ends_on ?? today
  const days = daysBetween(chapter.starts_on, end) + 1
  return (
    <div className="card bg-gradient-to-br from-rose-soft/70 to-surface p-5">
      <p className="label text-rose">{chapter.ends_on ? "A chapter" : "The chapter you're in"}</p>
      <p className="mt-2 font-serif text-2xl text-ink">{chapter.title}</p>
      {chapter.subtitle && <p className="mt-1 text-sm text-ink-soft">{chapter.subtitle}</p>}
      <p className="mt-3 text-xs text-muted">
        {shortDate(chapter.starts_on)} → {chapter.ends_on ? shortDate(chapter.ends_on) : "now"} · {days} {days === 1 ? "day" : "days"}
      </p>
    </div>
  )
}
