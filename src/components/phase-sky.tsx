"use client"

import { useEffect, useState } from "react"

import { phaseAt, type Phase } from "@/lib/dates"

const STARS = [
  [8, 12], [18, 6], [27, 18], [41, 9], [55, 4], [63, 15], [72, 7], [84, 13], [92, 5], [36, 26], [78, 24], [12, 30],
] as const

/**
 * The ambient light behind every page follows the day: peach at dawn, soft rose by day,
 * amber at golden hour, and indigo with a few faint stars at night.
 * Starts from the server's guess (no flash) and keeps up with the clock.
 */
export default function PhaseSky({ initial }: { initial: Phase }) {
  const [phase, setPhase] = useState<Phase>(initial)

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setPhase(phaseAt(d.getHours() * 60 + d.getMinutes()))
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.phase = phase
  }, [phase])

  return (
    <div aria-hidden className="sky pointer-events-none fixed inset-0 -z-10" data-phase={phase}>
      <div className="sky-layer sky-dawn" />
      <div className="sky-layer sky-day" />
      <div className="sky-layer sky-golden" />
      <div className="sky-layer sky-night">
        {STARS.map(([x, y], i) => (
          <span key={i} className="star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.7) % 5}s` }} />
        ))}
      </div>
    </div>
  )
}
