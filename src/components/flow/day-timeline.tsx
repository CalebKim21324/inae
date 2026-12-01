"use client"

import { useEffect, useState } from "react"
import { motion } from "motion/react"

type Ev = { id: string; title: string; start: string; end: string; allDay: boolean; location: string | null }
type Placed = Ev & { s: number; en: number; top: number; height: number; lane: number; lanes: number; tint: string }

const EASE = [0.22, 1, 0.36, 1] as const
const HOUR = 30 // px per hour
const TINTS = ["#5b8fd1", "#d0694f", "#7fa58a", "#a07cc5", "#c9a24f", "#d17d8f"]
const tintFor = (title: string) => TINTS[[...title.replace(/\d+/g, "")].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length]

const fmt = (ms: number, timeZone: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone, ...o }).format(new Date(ms))
const dayKey = (ms: number, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms))
const minutesOf = (ms: number, tz: string) => {
  const [h, m] = fmt(ms, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).split(":").map(Number)
  return h * 60 + m
}
const short = (ms: number, tz: string) => fmt(ms, tz, { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(" ", "").toLowerCase()
const span = (ms: number) => {
  const m = Math.max(1, Math.round(ms / 60000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`
}
const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h < 12 || h === 24 ? "a" : "p"}`

/** Side-by-side lanes for events that overlap on the same day. */
function lay(list: Omit<Placed, "lane" | "lanes">[]): Placed[] {
  const out: Placed[] = []
  let group: Placed[] = []
  let groupEnd = -1
  const flush = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1))
    group.forEach((g) => out.push({ ...g, lanes }))
    group = []
  }
  for (const e of [...list].sort((a, b) => a.s - b.s)) {
    if (e.s >= groupEnd && group.length) flush()
    const used = new Set(group.filter((g) => g.en > e.s).map((g) => g.lane))
    let lane = 0
    while (used.has(lane)) lane++
    group.push({ ...e, lane, lanes: 1 })
    groupEnd = Math.max(groupEnd, e.en)
  }
  if (group.length) flush()
  return out
}

/**
 * Your week like a calendar: a column per day, events as blocks sized to how long they run,
 * with their time and place, and a red line at the current minute. A line on top says
 * what's happening now or next.
 */
export default function DayTimeline({ events, days, today, timeZone, connected }: { events: Ev[]; days: string[]; today: string; timeZone: string; connected: boolean }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  if (!connected) return <p className="text-ink-soft">Connect Google Calendar to see your days here.</p>

  const timed = events.filter((e) => !e.allDay).map((e) => ({ ...e, s: Date.parse(e.start), en: Date.parse(e.end) }))
  const nowMin = now === null ? null : minutesOf(now, timeZone)

  // hours shown: at least 9 AM–6 PM, stretched to fit every event (and the current time, today)
  const mins = timed.flatMap((e) => [minutesOf(e.s, timeZone), minutesOf(e.en, timeZone) || 24 * 60])
  const startH = Math.max(0, Math.min(9, ...mins.map((m) => Math.floor(m / 60))))
  const endH = Math.min(24, Math.max(18, ...mins.map((m) => Math.ceil(m / 60)), nowMin !== null ? Math.ceil((nowMin + 1) / 60) : 0))
  const hours = Array.from({ length: endH - startH }, (_, i) => startH + i)
  const height = (endH - startH) * HOUR

  const byDay = days.map((day) => {
    const list = timed
      .filter((e) => dayKey(e.s, timeZone) === day)
      .map((e) => {
        const a = minutesOf(e.s, timeZone)
        const b = Math.max(a + 20, dayKey(e.en, timeZone) === day ? minutesOf(e.en, timeZone) : 24 * 60)
        return { ...e, top: ((a - startH * 60) / 60) * HOUR, height: ((b - a) / 60) * HOUR, tint: tintFor(e.title) }
      })
    return { day, allDay: events.filter((e) => e.allDay && e.start.slice(0, 10) <= day && e.end.slice(0, 10) > day), placed: lay(list) }
  })

  // a line on top: where you are right now
  const todays = timed.filter((e) => dayKey(e.s, timeZone) === today)
  const live = now !== null ? todays.find((e) => e.s <= now && now < e.en) : undefined
  const next = now !== null ? timed.find((e) => e.s > now) : undefined
  const summary = live
    ? { lead: "Now", text: live.title, sub: `${span(live.en - now!)} left` }
    : next
      ? { lead: dayKey(next.s, timeZone) === today ? "Next" : `Next · ${fmt(next.s, timeZone, { weekday: "long" })}`, text: next.title, sub: dayKey(next.s, timeZone) === today ? `in ${span(next.s - now!)}` : short(next.s, timeZone) }
      : { lead: "Open", text: "Nothing coming up.", sub: "" }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-rose">{now === null ? " " : summary.lead}</p>
          <p className="mt-1 truncate font-serif text-3xl leading-tight text-ink">{now === null ? " " : summary.text}</p>
        </div>
        {summary.sub && now !== null && <p className="shrink-0 pb-1 font-serif text-lg text-sage">{summary.sub}</p>}
      </div>

      <div className="scroll-soft mt-5 overflow-x-auto md:overflow-visible">
        <div className="min-w-[28rem] md:min-w-0">
          {/* day headers */}
          <div className="grid grid-cols-[2.1rem_repeat(7,minmax(0,1fr))]">
            <span />
            {byDay.map(({ day }) => {
              const isToday = day === today
              const d = new Date(`${day}T12:00:00Z`)
              return (
                <div key={day} className="flex flex-col items-center pb-2">
                  <span className={`text-[10px] uppercase tracking-wider ${isToday ? "text-rose" : "text-muted"}`}>{new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d)}</span>
                  <span className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-serif text-base ${isToday ? "bg-rose text-paper shadow-soft" : "text-ink"}`}>{d.getUTCDate()}</span>
                </div>
              )
            })}
          </div>

          {/* all-day */}
          {byDay.some((d) => d.allDay.length) && (
            <div className="grid grid-cols-[2.1rem_repeat(7,minmax(0,1fr))] gap-y-1 pb-1">
              <span />
              {byDay.map(({ day, allDay }) => (
                <div key={day} className="space-y-0.5 px-0.5">
                  {allDay.map((e) => (
                    <p key={e.id} className="truncate rounded-md px-1.5 py-0.5 text-[10px] text-white" style={{ background: tintFor(e.title) }}>
                      {e.title}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* the grid */}
          <div className="relative grid grid-cols-[2.1rem_repeat(7,minmax(0,1fr))] border-t border-line/70" style={{ height }}>
            {/* hour labels + lines */}
            <div className="relative">
              {hours.map((h, i) => (
                <span key={h} className="absolute right-1 -translate-y-1/2 whitespace-nowrap text-[8.5px] text-muted tabular-nums" style={{ top: i * HOUR }}>
                  {i === 0 ? "" : hourLabel(h)}
                </span>
              ))}
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[2.1rem] right-0">
              {hours.map((h, i) => (
                <span key={h} className="absolute inset-x-0 border-t border-line/50" style={{ top: i * HOUR }} />
              ))}
            </div>

            {byDay.map(({ day, placed }, col) => {
              const isToday = day === today
              return (
                <div key={day} className={`relative border-l border-line/50 ${isToday ? "bg-rose-soft/20" : ""}`}>
                  {placed.map((e, i) => {
                    const past = now !== null && e.en <= now
                    const w = 100 / e.lanes
                    return (
                      <motion.div
                        key={e.id}
                        title={`${e.title}\n${short(e.s, timeZone)} – ${short(e.en, timeZone)}${e.location ? `\n${e.location}` : ""}`}
                        className="absolute overflow-hidden rounded-md px-1.5 py-0.5 text-white shadow-soft"
                        style={{ top: e.top + 1, height: Math.max(18, e.height - 2), left: `calc(${e.lane * w}% + 2px)`, width: `calc(${w}% - 4px)`, background: e.tint, opacity: past ? 0.45 : 1 }}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: past ? 0.45 : 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, ease: EASE, delay: 0.05 * col + 0.04 * i }}
                        whileHover={{ scale: 1.03, zIndex: 5 }}
                      >
                        <p className="truncate text-[10.5px] font-semibold leading-tight">{e.title}</p>
                        {e.height > 26 && <p className="truncate text-[10px] leading-tight opacity-90">{short(e.s, timeZone)} – {short(e.en, timeZone)}</p>}
                        {e.height > 42 && e.location && <p className="truncate text-[10px] leading-tight opacity-80">{e.location}</p>}
                      </motion.div>
                    )
                  })}
                  {isToday && nowMin !== null && nowMin >= startH * 60 && nowMin <= endH * 60 && (
                    <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: ((nowMin - startH * 60) / 60) * HOUR }}>
                      <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full bg-[#e5484d] shadow-[0_0_0_3px_color-mix(in_oklab,#e5484d_25%,transparent)]" />
                      <span className="block h-0.5 bg-[#e5484d]" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
