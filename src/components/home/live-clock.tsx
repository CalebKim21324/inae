"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"

import { EASE, SPRING } from "@/components/motion"

const STYLES = ["contrast", "korean"] as const
type Style = (typeof STYLES)[number]
const STYLE_LABEL: Record<Style, string> = { contrast: "English", korean: "한국어" }
const STORE = "inae:clock-style"

type T = { h24: number; h12: number; m: number; s: number; period: string; zone: string }

function timeIn(d: Date, timeZone: string): T {
  const f = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23", timeZone, timeZoneName: "short" }).formatToParts(d)
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "0"
  const h24 = Number(get("hour")) % 24
  return { h24, h12: h24 % 12 || 12, m: Number(get("minute")), s: Number(get("second")), period: h24 < 12 ? "AM" : "PM", zone: get("timeZoneName") }
}

/**
 * The time: bold hours with light minutes, or the Korean way (오후 9시 41분).
 * Tap to switch; your choice is remembered on this device.
 */
export default function LiveClock({ timeZone, initial }: { timeZone: string; initial: string }) {
  const [now, setNow] = useState<Date | null>(null)
  const [style, setStyle] = useState<Style>("contrast")

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE) as Style | null
      if (saved && STYLES.includes(saved)) setStyle(saved)
    } catch {}
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const next = () => {
    const s = STYLES[(STYLES.indexOf(style) + 1) % STYLES.length]
    setStyle(s)
    try {
      localStorage.setItem(STORE, s)
    } catch {}
  }

  // Before hydration: the server's time as plain text, so nothing jumps.
  const t = now ? timeIn(now, timeZone) : null

  return (
    <div className="flex flex-col items-start gap-2 lg:items-end">
      <button type="button" onClick={next} title="Tap to switch English / 한국어" aria-label={`Time ${initial}. Change clock style`} className="group text-left lg:text-right">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={t ? style : "ssr"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {!t ? (
              <span className="text-5xl tracking-[-0.05em] text-ink tabular-nums md:text-6xl">
                <span className="font-semibold">{initial.split(/\s/)[0].split(":")[0]}</span>
                <span className="mx-0.5 font-extralight text-muted">:</span>
                <span className="font-extralight text-ink-soft">{initial.split(/\s/)[0].split(":")[1]}</span>
              </span>
            ) : style === "contrast" ? (
              <Contrast t={t} />
            ) : (
              <Korean t={t} />
            )}
          </motion.div>
        </AnimatePresence>
      </button>

      {/* which style, as tiny dots */}
      <div className="flex items-center gap-2" aria-hidden>
        <span className="label text-muted/70">{STYLE_LABEL[style]}</span>
        <span className="flex gap-1">
          {STYLES.map((s) => (
            <motion.span key={s} animate={{ width: s === style ? 12 : 4, opacity: s === style ? 0.9 : 0.35 }} transition={SPRING} className="h-1 rounded-full bg-ink-soft" />
          ))}
        </span>
      </div>
    </div>
  )
}

/* ── Styles ──────────────────────────────────────────────────────────────── */

/** Contrast: heavy hours, featherweight minutes. */
function Contrast({ t }: { t: T }) {
  return (
    <span className="flex items-baseline">
      <span className="text-5xl font-semibold tracking-[-0.05em] text-ink tabular-nums md:text-6xl">
        <Roll value={`${t.h12}`} />
      </span>
      <span className="mx-0.5 -translate-y-[0.04em] text-5xl font-extralight text-muted md:text-6xl">:</span>
      <span className="text-5xl font-extralight tracking-[-0.03em] text-ink-soft tabular-nums md:text-6xl">
        <Roll value={String(t.m).padStart(2, "0")} />
      </span>
      <span className="ml-2 text-xs font-medium uppercase tracking-wider text-rose">{t.period}</span>
    </span>
  )
}

/** 한국어: 오후 9시 41분. */
function Korean({ t }: { t: T }) {
  return (
    <span className="flex items-baseline gap-2" lang="ko">
      <span className="text-lg font-medium text-rose">{t.h24 < 12 ? "오전" : "오후"}</span>
      <span className="text-5xl font-light tracking-tight text-ink tabular-nums md:text-6xl">
        <Roll value={`${t.h12}`} />
        <span className="text-2xl text-muted md:text-3xl">시 </span>
        <Roll value={`${t.m}`} />
        <span className="text-2xl text-muted md:text-3xl">분</span>
      </span>
    </span>
  )
}

/** Digits slide up as they change. */
function Roll({ value }: { value: string }) {
  return (
    <span className="inline-flex overflow-hidden">
      {value.split("").map((ch, i) => (
        <span key={`${value.length}-${i}`} className="relative inline-block">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={ch} className="inline-block" initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-60%", opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  )
}
