"use client"

import { useEffect, useState } from "react"

const ARC_START = 6 * 60 // 6 AM
const ARC_END = 24 * 60 // midnight

const minutesIn = (d: Date, timeZone: string) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(d).split(":").map(Number)
  return h * 60 + m
}

/** Point on the day's arc for a time (minutes since midnight). */
function arcPoint(min: number) {
  const t = Math.min(1, Math.max(0, (min - ARC_START) / (ARC_END - ARC_START)))
  const a = Math.PI * (1 - t)
  return { x: 150 + 128 * Math.cos(a), y: 136 - 112 * Math.sin(a) }
}

/** The day as a sun's path: where you are now (moving with the clock) and where your events sit. */
export default function DayArc({
  events,
  timeZone,
  initialNow,
}: {
  events: { id: string; start: string; end: string; allDay: boolean }[]
  timeZone: string
  initialNow: string
}) {
  // Start from the server's time so the first paint matches, then follow the clock.
  const [now, setNow] = useState(() => new Date(initialNow))
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const min = minutesIn(now, timeZone)
  const sun = arcPoint(min)
  const night = min >= 19 * 60 || min < ARC_START
  const start = arcPoint(ARC_START)
  const done = `M ${start.x} ${start.y} A 128 112 0 0 1 ${sun.x} ${sun.y}`
  const color = night ? "#9fa8d6" : "var(--rose)"

  return (
    <svg viewBox="0 0 300 150" className="mt-2 w-full" role="img" aria-label="Your day so far">
      <defs>
        <radialGradient id="sun-glow">
          <stop offset="0%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M 22 136 A 128 112 0 0 1 278 136" fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
      <path d={done} fill="none" stroke="var(--rose)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" style={{ transition: "d 1s ease" }} />
      <line x1="10" y1="136" x2="290" y2="136" stroke="var(--line)" strokeWidth="1" />

      {events
        .filter((e) => !e.allDay)
        .map((e) => {
          const p = arcPoint(minutesIn(new Date(e.start), timeZone))
          const past = new Date(e.end).getTime() < now.getTime()
          return <circle key={e.id} cx={p.x} cy={p.y} r="4" fill={past ? "var(--muted)" : "var(--sage)"} stroke="var(--surface)" strokeWidth="2" />
        })}

      <g style={{ transform: `translate(${sun.x}px, ${sun.y}px)`, transition: "transform 1s ease" }}>
        <circle r="20" fill="url(#sun-glow)">
          <animate attributeName="r" values="17;22;17" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle r="6.5" fill={color} stroke="var(--surface)" strokeWidth="2" />
      </g>

      <text x="22" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">6a</text>
      <text x="150" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">3p</text>
      <text x="278" y="148" textAnchor="middle" className="fill-[var(--muted)] text-[9px]">12a</text>
    </svg>
  )
}
