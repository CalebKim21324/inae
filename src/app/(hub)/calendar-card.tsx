import { calendarConfigured, formatDay, formatTime, getEvents } from "@/lib/calendar"
import { shiftDay, zonedStart } from "@/lib/dates"

/** Today's events + the next few days. Streams in on its own so it never holds up the page. */
export default async function CalendarBody({ today }: { today: string }) {
  if (!calendarConfigured) return <p className="mt-4 text-sm text-muted">Connect your Google Calendar to see your day here.</p>

  const events = await getEvents(zonedStart(today), zonedStart(shiftDay(today, { days: 4 })))
  const now = new Date().toISOString()
  const tomorrowStart = zonedStart(shiftDay(today, { days: 1 })).toISOString()
  const todaysEvents = events.filter((e) => e.start < tomorrowStart)
  const upcoming = events.filter((e) => e.start >= tomorrowStart).slice(0, 4)
  const nextId = todaysEvents.find((e) => !e.allDay && e.end > now)?.id

  return (
    <div className="rise">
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
                {next && (
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                  </span>
                )}
                <span className={`min-w-0 truncate text-ink ${next ? "font-medium" : ""}`}>{e.title}</span>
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
    </div>
  )
}

export function CalendarSkeleton() {
  return (
    <div className="mt-4 space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="h-3.5 w-12 animate-pulse rounded-full bg-line/70" />
          <div className="h-3.5 flex-1 animate-pulse rounded-full bg-line/70" style={{ maxWidth: `${80 - i * 18}%` }} />
        </div>
      ))}
    </div>
  )
}
