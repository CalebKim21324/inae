import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { shiftDay } from "@/lib/dates"
import { MOOD_COLORS, MOODS } from "@/lib/types"

type DayEntry = { id: string; entry_date: string; mood: number | null }
type DayMoment = { id: string; moment_date: string }

const weekday = (day: string) => {
  const [y, m, d] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)))
}

/**
 * The last two weeks at a glance: a dot for each day you wrote (colored by mood)
 * and a small spark for each moment kept. A gentle mirror, not a streak counter.
 */
export default function WeekRibbon({ today, entries, moments }: { today: string; entries: DayEntry[]; moments: DayMoment[] }) {
  const days = Array.from({ length: 14 }, (_, i) => shiftDay(today, { days: i - 13 }))
  const pages = new Set(entries.map((e) => e.entry_date)).size
  const kept = moments.length

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label">Your last two weeks</p>
        <Link href="/timeline" className="group inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-rose">
          {pages} {pages === 1 ? "day" : "days"} written · {kept} {kept === 1 ? "moment" : "moments"}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <ol className="mt-5 grid grid-cols-7 gap-y-4 sm:grid-cols-14">
        {days.map((day, i) => {
          const entry = entries.find((e) => e.entry_date === day)
          const moment = moments.find((m) => m.moment_date === day)
          const isToday = day === today
          const href = entry ? `/journal/${entry.id}` : moment ? `/moments?m=${moment.id}` : undefined
          const color = entry?.mood ? MOOD_COLORS[entry.mood - 1] : undefined
          const title = [entry ? (entry.mood ? `Wrote · ${MOODS[entry.mood - 1]}` : "Wrote") : null, moment ? "Moment kept" : null].filter(Boolean).join(" · ")

          const cell = (
            <span className="flex flex-col items-center gap-1.5">
              <span className={`text-[10px] ${isToday ? "font-medium text-rose" : "text-muted"}`}>{weekday(day)}</span>
              <span
                className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs transition-transform duration-300 group-hover:scale-110 ${
                  isToday ? "ring-2 ring-rose/60 ring-offset-2 ring-offset-surface" : ""
                } ${entry ? "text-paper" : "text-muted"}`}
                style={{
                  background: entry ? (color ?? "var(--ink-soft)") : "transparent",
                  boxShadow: entry ? undefined : "inset 0 0 0 1px var(--line)",
                }}
              >
                {Number(day.slice(8))}
              </span>
              <span className={`h-1.5 w-1.5 rounded-full ${moment ? "bg-sage" : "bg-transparent"}`} />
            </span>
          )

          return (
            <li key={day} className="rise flex justify-center" style={{ animationDelay: `${i * 30}ms` }} title={title || undefined}>
              {href ? (
                <Link href={href} className="group">
                  {cell}
                </Link>
              ) : (
                cell
              )}
            </li>
          )
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink-soft" /> wrote
        </span>
        {MOODS.map((m, i) => (
          <span key={m} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: MOOD_COLORS[i] }} /> {m.toLowerCase()}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-sage" /> moment
        </span>
      </div>
    </div>
  )
}
