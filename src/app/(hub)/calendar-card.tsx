import { calendarConfigured, formatDay, formatTime, getEvents, type CalendarEvent } from "@/lib/calendar"
import { minutesOfDay, shiftDay, zonedStart } from "@/lib/dates"

const ARC_START = 6 * 60 // 6 AM
const ARC_END = 24 * 60 // midnight

/** Point on the day's arc for a time (minutes since midnight). */
function arcPoint(min: number) {
  const t = Math.min(1, Math.max(0, (min - ARC_START) / (ARC_END - ARC_START)))
  const a = Math.PI * (1 - t)
  return { x: 150 + 128 * Math.cos(a), y: 136 - 112 * Math.sin(a) }
}

/** The day as a sun's path: where you are now, and where your events sit. */
function DayArc({ events }: { events: CalendarEvent[] }) {
  const now = minutesOfDay(new Date())
  const sun = arcPoint(now)
  const night = now >= 19 * 60 || now < ARC_START
  const done = `M ${arcPoint(ARC_START).x} ${arcPoint(ARC_START).y} A 128 112 0 0 1 ${sun.x} ${sun.y}`

  return (
    <svg viewBox="0 0 300 150" className="mt-2 w-full" role="img" aria-label="Your day so far">
      <defs>
        <radialGradient id="sun-glow">
          <stop offset="0%" stopColor={night ? "#9fa8d6" : "var(--rose)"} stopOpacity="0.55" />
          <stop offset="100%" stopColor={night ? "#9fa8d6" : "var(--rose)"} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M 22 136 A 128 112 0 0 1 278 136" fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
      <path d={done} fill="none" stroke="var(--rose)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <line x1="10" y1="136" x2="290" y2="136" stroke="var(--line)" strokeWidth="1" />

      {events
        .filter((e) => !e.allDay)
        .map((e) => {
          const p = arcPoint(minutesOfDay(new Date(e.start)))
          const past = new Date(e.end).getTime() < Date.now()
          return <circle key={e.id} cx={p.x} cy={p.y} r="4" fill={past ? "var(--muted)" : "var(--sage)"} stroke="var(--surface)" strokeWidth="2" />
        })}

      <circle cx={sun.x} cy={sun.y} r="20" fill="url(#sun-glow)">
        <animate attributeName="r" values="17;22;17" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx={sun.x} cy={sun.y} r="6.5" fill={night ? "#9fa8d6" : "var(--rose)"} stroke="var(--surface)" strokeWidth="2" />

      <text x="22" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">6a</text>
      <text x="150" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">3p</text>
      <text x="278" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">12a</text>
    </svg>
  )
}

/** Today's events + the next few days. Streams in on its own so it never holds up the page. */
export default async function CalendarBody({ today }: { today: string }) {
  if (!calendarConfigured)
    return (
      <>
        <DayArc events={[]} />
        <p className="mt-4 text-sm text-muted">Connect your Google Calendar to see your day here.</p>
      </>
    )

  const events = await getEvents(zonedStart(today), zonedStart(shiftDay(today, { days: 4 })))
  const now = new Date().toISOString()
  const tomorrowStart = zonedStart(shiftDay(today, { days: 1 })).toISOString()
  const todaysEvents = events.filter((e) => e.start < tomorrowStart)
  const upcoming = events.filter((e) => e.start >= tomorrowStart).slice(0, 4)
  const nextId = todaysEvents.find((e) => !e.allDay && e.end > now)?.id

  return (
    <div className="rise">
      <DayArc events={todaysEvents} />
      {todaysEvents.length === 0 ? (
        <p className="mt-4 font-serif text-lg text-ink-soft">Nothing scheduled. An open day.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {todaysEvents.map((e) => {
            const past = !e.allDay && e.end <= now
            const next = e.id === nextId
            return (
              <li key={e.id} className={`flex items-center gap-3 text-sm transition-opacity ${past ? "opacity-45" : ""}`}>
                <span className="w-16 shrink-0 font-mono text-xs text-muted">{e.allDay ? "All day" : formatTime(e.start)}</span>
                <span className={`relative flex h-2 w-2 shrink-0 ${next ? "" : "opacity-0"}`}>
                  {next && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                </span>
                <span className={`min-w-0 truncate text-ink ${next ? "font-medium" : ""}`}>{e.title}</span>
              </li>
            )
          })}
        </ul>
      )}
      {upcoming.length > 0 && (
        <div className="mt-6 border-t border-line pt-4">
          <p className="label">Coming up</p>
          <ul className="mt-3 space-y-2">
            {upcoming.map((e) => (
              <li key={e.id} className="flex gap-3 text-xs text-muted">
                <span className="w-16 shrink-0">{formatDay(e.start)}</span>
                <span className="truncate text-ink-soft">{e.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function CalendarSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mx-auto mt-4 h-24 w-full animate-pulse rounded-t-full bg-line/40" />
      <div className="mt-5 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="h-3.5 w-12 animate-pulse rounded-full bg-line/70" />
            <div className="h-3.5 flex-1 animate-pulse rounded-full bg-line/70" style={{ maxWidth: `${80 - i * 18}%` }} />
          </div>
        ))}
      </div>
    </div>
  )
}
