import "server-only"

import { createClient } from "@/lib/supabase/server"
import { dayLine, daysBetween, greeting, isoDay, longDate, minutesOfDay, phaseNow, promptFor, shiftDay, shortDate, TIME_ZONE, zonedStart } from "@/lib/dates"
import { wordOfDay } from "@/lib/votd"
import { verseOfDay } from "@/lib/faith"
import { calendarConfigured, getEvents } from "@/lib/calendar"
import { withPhotoUrls } from "@/lib/moments"
import type { Chapter, Moment, MomentView } from "@/lib/types"

export type Memory = {
  id: string
  kind: "entry" | "moment"
  label: string
  date: string
  text: string
  href: string
  photo: string | null
  art: MomentView["art"]
}

export type RiverItem =
  | { kind: "entry"; id: string; date: string; title: string | null; text: string; mood: number | null }
  | { kind: "moment"; id: string; date: string; caption: string | null; photo: string | null; art: MomentView["art"] }
  | { kind: "chapter"; id: string; date: string; title: string; subtitle: string | null }

const excerpt = (body: string, n = 160) => {
  const line = body.split("\n").find((l) => l.trim())?.trim() ?? ""
  return line.length > n ? `${line.slice(0, n)}…` : line
}

/** The server's idea of now, so the sky and clock paint correctly before hydration. */
export function nowProps() {
  const d = new Date()
  return {
    timeZone: TIME_ZONE,
    minutes: minutesOfDay(d),
    clock: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE }).format(d),
  }
}

/** Everything Today shows, in one round trip. */
export async function loadHome() {
  const supabase = await createClient()
  const today = isoDay()
  const since = shiftDay(today, { days: -120 })
  const past = [
    { day: shiftDay(today, { months: -1 }), label: "A month ago" },
    { day: shiftDay(today, { years: -1 }), label: "A year ago" },
    { day: shiftDay(today, { years: -2 }), label: "Two years ago" },
  ]

  const [chapters, todayEntry, thoughts, pastEntries, pastMoments, verses, values, goals, entries, moments, prayers, reading] = await Promise.all([
    supabase.from("chapters").select("*").order("starts_on", { ascending: false }),
    supabase.from("entries").select("id, title, body").eq("entry_date", today).order("created_at").limit(1),
    supabase.from("thoughts").select("id, body").eq("status", "inbox").order("created_at", { ascending: false }).limit(3),
    supabase.from("entries").select("id, title, body, entry_date").in("entry_date", past.map((p) => p.day)),
    supabase.from("moments").select("*").in("moment_date", past.map((p) => p.day)),
    supabase.from("verses").select("id, reference, text, note, saved_on").order("saved_on", { ascending: false }),
    supabase.from("core_values").select("id, name, why").order("position"),
    supabase.from("goals").select("*").eq("status", "open").order("created_at"),
    supabase.from("entries").select("id, entry_date, title, body, mood").gte("entry_date", since).order("entry_date", { ascending: false }),
    supabase.from("moments").select("*").gte("moment_date", since).order("moment_date", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("prayers").select("id, body").is("answered_on", null).order("prayed_on", { ascending: false }),
    supabase.from("readings").select("passage").eq("read_on", today).limit(1),
  ])

  const [momentViews, pastViews, word, events] = await Promise.all([
    withPhotoUrls(supabase, (moments.data ?? []) as Moment[], true),
    withPhotoUrls(supabase, (pastMoments.data ?? []) as Moment[], true),
    wordOfDay(verses.data ?? [], today),
    calendarConfigured ? getEvents(zonedStart(today), zonedStart(shiftDay(today, { days: 7 }))) : Promise.resolve([]),
  ])

  const allChapters = (chapters.data ?? []) as Chapter[]
  const chapter = allChapters.find((c) => !c.ends_on) ?? null
  const entry = todayEntry.data?.[0] ?? null
  const valueList = values.data ?? []
  const value = valueList.length ? valueList[daysBetween("2026-01-01", today) % valueList.length] : null
  const entryList = (entries.data ?? []).filter((e) => e.title || e.body?.trim())

  const memories: Memory[] = past.flatMap((p) => [
    ...pastViews
      .filter((m) => m.moment_date === p.day)
      .map((m) => ({ id: m.id, kind: "moment" as const, label: p.label, date: m.moment_date, text: m.caption || "A moment", href: `/moments?m=${m.id}`, photo: m.photos[0]?.url ?? null, art: m.art })),
    ...(pastEntries.data ?? [])
      .filter((e) => e.entry_date === p.day)
      .map((e) => ({ id: e.id, kind: "entry" as const, label: p.label, date: e.entry_date, text: e.title || excerpt(e.body, 200), href: `/journal/${e.id}`, photo: null, art: null })),
  ])

  const week = Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(today, { days: i - 6 })
    const e = entryList.find((x) => x.entry_date === day)
    return { day, wrote: !!e, mood: e?.mood ?? null, moment: momentViews.some((m) => m.moment_date === day), href: e ? `/journal/${e.id}` : null }
  })

  const river: RiverItem[] = [
    ...entryList.map((e) => ({ kind: "entry" as const, id: e.id, date: e.entry_date, title: e.title, text: excerpt(e.body, 260), mood: e.mood })),
    ...momentViews.map((m) => ({ kind: "moment" as const, id: m.id, date: m.moment_date, caption: m.caption, photo: m.photos[0]?.url ?? null, art: m.art })),
    ...allChapters.filter((c) => c.starts_on >= since).map((c) => ({ kind: "chapter" as const, id: c.id, date: c.starts_on, title: c.title, subtitle: c.subtitle })),
  ].sort((a, b) => (a.date === b.date ? (a.kind === "chapter" ? 1 : -1) : a.date < b.date ? 1 : -1))

  return {
    today,
    phase: phaseNow(),
    greeting: greeting(),
    dayLine: dayLine(),
    longDate: longDate(today),
    prompt: promptFor(today),
    chapter: chapter ? { title: chapter.title, subtitle: chapter.subtitle, day: daysBetween(chapter.starts_on, today) + 1, since: shortDate(chapter.starts_on) } : null,
    entry: entry && (entry.title || entry.body) ? { id: entry.id, title: entry.title as string | null, text: excerpt(entry.body, 220) } : null,
    entryId: (entry?.id as string | undefined) ?? null,
    reflected: /(^|\n)Evening\n/.test((entry?.body as string | undefined) ?? ""),
    value: value ? { name: value.name as string, why: value.why as string | null, goals: (goals.data ?? []).filter((g) => g.value_id === value.id).slice(0, 3).map((g) => g.title as string) } : null,
    verse: word,
    savedVerses: (() => {
      const all = (verses.data ?? []).filter((v) => v.text?.trim()).map((v) => ({ id: v.id as string, reference: v.reference as string, text: v.text as string, note: (v.note as string | null) ?? null }))
      const todays = all.length ? verseOfDay(all, today).id : null
      return { today: all.find((v) => v.id === todays) ?? null, others: all.filter((v) => v.id !== todays).slice(0, 2), count: all.length }
    })(),
    calendar: { connected: calendarConfigured, today, days: Array.from({ length: 7 }, (_, i) => shiftDay(today, { days: i })), tomorrow: zonedStart(shiftDay(today, { days: 1 })).toISOString(), events: events.map((e) => ({ id: e.id, title: e.title, start: e.start, end: e.end, allDay: e.allDay, location: e.location ?? null })) },
    lifeGoals: (goals.data ?? [])
      .filter((g) => g.horizon === "life")
      .map((g) => ({ id: g.id as string, title: g.title as string, valueId: g.value_id as string | null, why: (g.note as string | null) ?? null, next: (g.next_step as string | null | undefined) ?? null, due: (g.due_on as string | null) ?? null })),
    values: valueList.map((v) => ({ id: v.id as string, name: v.name as string, why: v.why as string | null })),
    prayers: (prayers.data ?? []).slice(0, 3).map((p) => ({ id: p.id as string, body: p.body as string })),
    openPrayers: prayers.data?.length ?? 0,
    readToday: (reading.data?.[0]?.passage as string | undefined) ?? null,
    moments: momentViews.slice(0, 8),
    memories,
    thoughts: (thoughts.data ?? []).map((t) => ({ id: t.id as string, body: t.body as string })),
    week,
    river,
  }
}

export type Home = Awaited<ReturnType<typeof loadHome>>
