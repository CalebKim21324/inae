import ical, { type VEvent } from "node-ical"

/*
 * Read-only Google Calendar, via the calendar's private iCal address
 * (Google Calendar → Settings → your calendar → "Secret address in iCal format").
 * The URL lives only in the server env (GOOGLE_CALENDAR_ICS_URL), never in the browser.
 * Several calendars can be listed, separated by commas.
 */

export interface CalendarEvent {
  id: string
  title: string
  start: string // ISO
  end: string // ISO
  allDay: boolean
  location?: string
}

const TIME_ZONE = process.env.INAE_TIME_ZONE ?? "America/New_York"

export const calendarConfigured = Boolean(process.env.GOOGLE_CALENDAR_ICS_URL)

const text = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "val" in v ? String((v as { val: unknown }).val) : "")

// Parsed feeds, kept for 10 minutes: calendars don't need second-by-second freshness.
type Feed = ReturnType<typeof ical.sync.parseICS>
const FEED_TTL = 10 * 60 * 1000
const feeds = new Map<string, { at: number; data: Feed }>()
const inflight = new Map<string, Promise<Feed | null>>()

function feed(url: string): Promise<Feed | null> {
  const hit = feeds.get(url)
  if (hit && Date.now() - hit.at < FEED_TTL) return Promise.resolve(hit.data)
  if (!inflight.has(url)) {
    inflight.set(
      url,
      fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) })
        .then(async (res) => {
          if (!res.ok) return hit?.data ?? null
          const data = ical.sync.parseICS(await res.text())
          feeds.set(url, { at: Date.now(), data })
          return data
        })
        .catch(() => hit?.data ?? null)
        .finally(() => inflight.delete(url)),
    )
  }
  // A stale copy is used instantly while the fresh one loads in the background.
  return hit ? Promise.resolve(hit.data) : inflight.get(url)!
}

/** Events overlapping [from, to), recurring ones expanded, sorted by start. Empty on any error. */
export async function getEvents(from: Date, to: Date): Promise<CalendarEvent[]> {
  const urls = (process.env.GOOGLE_CALENDAR_ICS_URL ?? "").split(",").map((u) => u.trim()).filter(Boolean)
  if (urls.length === 0) return []

  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        const data = await feed(url)
        if (!data) return []
        const out: CalendarEvent[] = []
        for (const item of Object.values(data)) {
          if (!item || item.type !== "VEVENT") continue
          const ev = item as VEvent
          for (const inst of ical.expandRecurringEvent(ev, { from, to, expandOngoing: true })) {
            out.push({
              id: `${ev.uid}-${new Date(inst.start).toISOString()}`,
              title: text(inst.summary) || "(no title)",
              start: new Date(inst.start).toISOString(),
              end: new Date(inst.end ?? inst.start).toISOString(),
              allDay: Boolean(inst.isFullDay),
              location: text(ev.location) || undefined,
            })
          }
        }
        return out
      } catch {
        return []
      }
    }),
  )

  return results.flat().sort((a, b) => a.start.localeCompare(b.start))
}

/** "9:30 AM" in the user's time zone. */
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date(iso))
}

/** "Mon, Dec 1" in the user's time zone. */
export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE }).format(new Date(iso))
}
