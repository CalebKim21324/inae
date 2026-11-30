// Date helpers in the user's own time zone, so "today" means his today.

export const TIME_ZONE = process.env.INAE_TIME_ZONE ?? "America/New_York"

/** "2026-11-28" for a Date, in the user's time zone. */
export function isoDay(d: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
}

/** The instant a given ISO day starts in the user's time zone (DST-safe). */
export function zonedStart(day: string) {
  const utc = new Date(`${day}T00:00:00Z`)
  const asLocal = new Date(utc.toLocaleString("en-US", { timeZone: TIME_ZONE }))
  const asUtc = new Date(utc.toLocaleString("en-US", { timeZone: "UTC" }))
  return new Date(utc.getTime() + (asUtc.getTime() - asLocal.getTime()))
}

/** Shift an ISO day by whole days / months / years. */
export function shiftDay(day: string, { days = 0, months = 0, years = 0 }: { days?: number; months?: number; years?: number }) {
  const [y, m, d] = day.split("-").map(Number)
  const dt = new Date(Date.UTC(y + years, m - 1 + months, d + days))
  return dt.toISOString().slice(0, 10)
}

/** "Saturday, November 28" */
export function longDate(day: string) {
  const [y, m, d] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** "Nov 28, 2026" */
export function shortDate(day: string) {
  const [y, m, d] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** Whole days from `a` to `b` (ISO days). */
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

/** "Good morning" / "Good afternoon" / "Good evening" for the user's local hour. */
export function greeting(d: Date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: TIME_ZONE }).format(d))
  if (hour < 5) return "Still up"
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

// Gentle prompts: reflection, not productivity. One per day, stable for the whole day.
const PROMPTS = [
  "What made you smile today?",
  "Who did you think about today, and why?",
  "What do you want to remember about this week?",
  "Where did you see kindness today?",
  "What's been weighing on you, if anything?",
  "What are you grateful for right now?",
  "Describe today through one small detail.",
  "What felt like home today?",
  "What did you learn about yourself lately?",
  "If today had a song, what would it be?",
  "What would you tell yourself a year from now?",
  "Where did you feel God close today?",
]

export function promptFor(day: string) {
  const n = day.split("-").reduce((s, part) => s + Number(part), 0)
  return PROMPTS[n % PROMPTS.length]
}

/** Minutes since midnight for an instant, in the user's time zone. */
export function minutesOfDay(d: Date) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TIME_ZONE })
    .format(d)
    .split(":")
    .map(Number)
  return h * 60 + m
}

/** A quiet line under the greeting, by time of day. */
export function dayLine(d: Date = new Date()) {
  const hour = Math.floor(minutesOfDay(d) / 60)
  if (hour < 5) return "The world is quiet. Be gentle with yourself."
  if (hour < 12) return "A new day. Here's what you're carrying into it."
  if (hour < 17) return "Halfway through. Take a breath."
  if (hour < 21) return "Let the day settle. What's worth keeping?"
  return "Before you sleep, a few words about today."
}

/** Morning (before noon): lead with intention. Later: lead with reflection. */
export const isMorning = (d: Date = new Date()) => minutesOfDay(d) < 12 * 60

/** The light of the day: dawn, day, golden hour, night. Drives the sky and the home layout. */
export type Phase = "dawn" | "day" | "golden" | "night"

export function phaseAt(minutes: number): Phase {
  const h = minutes / 60
  if (h >= 5 && h < 10) return "dawn"
  if (h >= 10 && h < 17) return "day"
  if (h >= 17 && h < 20) return "golden"
  return "night"
}

export const phaseNow = (d: Date = new Date()) => phaseAt(minutesOfDay(d))
