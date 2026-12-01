"use client"

import { useEffect, useMemo, useState } from "react"
import { motion, useScroll, useTransform } from "motion/react"

/* The sky across a day: [minute, top colour, horizon colour]. Colours in between are blended. */
const STOPS: [number, string, string][] = [
  [0, "#0b1026", "#1c2347"],
  [270, "#111735", "#2a2d55"],
  [330, "#3a3f78", "#c98a8f"], // first light
  [400, "#8fa7d6", "#f4c2a1"], // sunrise
  [540, "#a9c6ea", "#f3e2d0"], // morning
  [780, "#9cc0e8", "#eef0ee"], // midday
  [960, "#a6bfe0", "#f2dfc9"], // afternoon
  [1080, "#7e8fc4", "#f2a879"], // golden hour
  [1170, "#4b4a86", "#e07c6e"], // sunset
  [1230, "#1f2453", "#6c4a7a"], // dusk
  [1320, "#0e1330", "#262a55"],
  [1440, "#0b1026", "#1c2347"],
]

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const [A, B] = [hex(a), hex(b)]
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`
}
const lum = (rgb: string) => {
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

export function skyAt(min: number) {
  const i = STOPS.findIndex((s) => s[0] > min)
  const [m0, t0, h0] = STOPS[i - 1]
  const [m1, t1, h1] = STOPS[i]
  const t = (min - m0) / (m1 - m0)
  const top = mix(t0, t1, t)
  const horizon = mix(h0, h1, t)
  return { top, horizon, dark: lum(top) < 0.45 }
}

const minutesIn = (d: Date, timeZone: string) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(d).split(":").map(Number)
  return h * 60 + m
}

const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 999 + n) + 1) / 2) % 1
  // rounded so the server's HTML and the browser agree to the digit (no hydration warning)
  const round = (v: number) => Math.round(v * 100) / 100
  return { x: round(r(1) * 100), y: round(r(2) * 62), s: round(1 + r(3) * 1.6), d: round(r(4) * 5) }
})

/**
 * A full-screen sky at the real minute: blended colours, the sun on its arc
 * (6 AM rising on the left, setting on the right by 8 PM), and the moon with stars at night.
 * As you scroll down, the sky slowly sinks and fades, like going back in time.
 */
export default function Sky({ timeZone, initialMinutes, children }: { timeZone: string; initialMinutes: number; children?: React.ReactNode }) {
  const [min, setMin] = useState(initialMinutes)
  useEffect(() => {
    const tick = () => setMin(minutesIn(new Date(), timeZone))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [timeZone])

  const sky = useMemo(() => skyAt(min), [min])
  const day = min >= 360 && min <= 1200
  // sun: 6:00 → 20:00 across; moon: 20:00 → 6:00
  const t = day ? (min - 360) / 840 : ((min - 1200 + 1440) % 1440) / 600
  const x = 8 + t * 84
  const y = 70 - Math.sin(Math.PI * t) * 52 // % from top
  const nightness = day ? Math.max(0, 1 - Math.min(min - 360, 1200 - min) / 60) : 1

  const { scrollY } = useScroll()
  const sink = useTransform(scrollY, [0, 700], [0, 120])
  const fade = useTransform(scrollY, [0, 650], [1, 0])

  return (
    <section className="relative h-[100svh] overflow-hidden" style={{ color: sky.dark ? "#f6f1ea" : "#221c18" }}>
      <motion.div aria-hidden className="absolute inset-0" style={{ y: sink, opacity: fade }}>
        <div className="absolute inset-0 transition-[background] duration-[3000ms]" style={{ background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.horizon} 100%)` }} />

        {/* stars */}
        <div className="absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: nightness }}>
          {STARS.map((s, i) => (
            <span key={i} className="star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
          ))}
        </div>

        {/* sun or moon */}
        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ left: `${x}%`, top: `${y}%`, opacity: 1, scale: 1 }}
          transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {day ? (
            <div className="relative">
              <div className="breathe-slow absolute -inset-24 rounded-full bg-[radial-gradient(circle,rgba(255,226,170,0.55),transparent_65%)]" />
              <div className="h-20 w-20 rounded-full bg-[radial-gradient(circle_at_40%_40%,#fff6df,#ffd38a_55%,#f6a96b)] shadow-[0_0_80px_20px_rgba(255,210,140,0.45)] md:h-28 md:w-28" />
            </div>
          ) : (
            <div className="relative">
              <div className="absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(200,210,255,0.22),transparent_65%)]" />
              <div className="h-14 w-14 rounded-full bg-[radial-gradient(circle_at_35%_35%,#fbf8ef,#d9dbe8_60%,#b9bdd3)] shadow-[0_0_60px_10px_rgba(200,210,255,0.25)] md:h-20 md:w-20">
                <div className="absolute left-[55%] top-[30%] h-3 w-3 rounded-full bg-[#c9ccdc]/70" />
                <div className="absolute left-[30%] top-[58%] h-2 w-2 rounded-full bg-[#c9ccdc]/60" />
              </div>
            </div>
          )}
        </motion.div>

        {/* soft hills of light at the horizon */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-paper to-transparent" />
      </motion.div>

      <motion.div className="relative z-10 flex h-full flex-col" style={{ opacity: fade }}>
        {children}
      </motion.div>
    </section>
  )
}
