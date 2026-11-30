"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Check, Compass } from "lucide-react"

import { setGoalStatus } from "@/app/(hub)/actions"
import { tintAt } from "@/lib/values"
import { EASE, SPRING } from "@/components/motion"

type V = { id: string; name: string; why: string | null }
type G = { id: string; title: string; value_id: string | null; horizon: string }

const HORIZON_LABEL: Record<string, string> = { week: "this week", month: "this month", season: "this season", year: "this year" }

/**
 * Today's value, why it matters, and the intentions growing from it.
 * Tap another value to bring it forward; check an intention off right here.
 */
export default function ValueSpotlight({ values, goals, start, label = "Living by today" }: { values: V[]; goals: G[]; start: number; label?: string }) {
  const [index, setIndex] = useState(values.length ? start % values.length : 0)
  const [grown, setGrown] = useState<Set<string>>(new Set())

  if (values.length === 0) {
    return (
      <Link href="/values" className="group flex h-full flex-col justify-between gap-6 p-6">
        <div>
          <p className="label flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-rose" /> Living by
          </p>
          <p className="mt-4 font-serif text-2xl leading-snug text-ink-soft">What do you want your days to be about? Name a value or two.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm text-rose">
          Name your values <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>
    )
  }

  // Values can change underneath (deleted elsewhere): stay in range.
  const i = Math.min(index, values.length - 1)
  const value = values[i]
  const tint = tintAt(i)
  const growing = goals.filter((g) => g.value_id === value.id && !grown.has(g.id)).slice(0, 3)
  const others = goals.filter((g) => g.value_id !== value.id && !grown.has(g.id)).length

  return (
    <div className="relative h-full overflow-hidden p-6 md:p-7">
      {/* the value's own light */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full blur-3xl"
        animate={{ backgroundColor: tint, opacity: 0.22 }}
        transition={{ duration: 0.8 }}
      />

      <div className="relative flex items-center justify-between gap-3">
        <p className="label flex items-center gap-2">
          <Compass className="h-3.5 w-3.5" style={{ color: tint }} /> {label}
        </p>
        <Link href="/values" className="text-xs text-muted transition-colors hover:text-rose">
          All values →
        </Link>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={value.id}
          className="relative"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          <p className="mt-4 font-serif text-4xl text-ink md:text-[2.75rem]">{value.name}</p>
          {value.why && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">{value.why}</p>}

          {growing.length > 0 && (
            <ul className="mt-5 space-y-1.5">
              <AnimatePresence initial={false}>
                {growing.map((g) => (
                  <motion.li
                    key={g.id}
                    layout
                    exit={{ opacity: 0, x: 20, transition: { duration: 0.25 } }}
                    className="flex items-center gap-3 rounded-xl bg-surface/70 px-3 py-2 backdrop-blur-sm"
                  >
                    <button
                      type="button"
                      aria-label="Mark as grown"
                      onClick={() => {
                        setGrown((s) => new Set(s).add(g.id))
                        void setGoalStatus(g.id, "done")
                      }}
                      className="press group/c flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors hover:bg-[var(--t)]"
                      style={{ borderColor: tint, ["--t" as string]: tint }}
                    >
                      <Check className="h-3 w-3 text-paper opacity-0 transition-opacity group-hover/c:opacity-100" strokeWidth={3} />
                    </button>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{g.title}</span>
                    <span className="shrink-0 text-[11px] text-muted">{HORIZON_LABEL[g.horizon] ?? ""}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          {growing.length === 0 && (
            <p className="mt-5 text-sm text-muted">
              Nothing held for this one yet.{" "}
              <Link href="/values" className="text-rose hover:underline">
                Add an intention
              </Link>
            </p>
          )}
        </motion.div>
      </AnimatePresence>

      {/* other values */}
      {values.length > 1 && (
        <div className="relative mt-6 flex flex-wrap items-center gap-1.5">
          {values.map((v, j) => {
            const on = j === i
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setIndex(j)}
                className={`press relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${on ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {on && <motion.span layoutId="spotlight-pill" transition={SPRING} className="absolute inset-0 rounded-full border border-line bg-surface shadow-soft" />}
                <span className="relative h-1.5 w-1.5 rounded-full" style={{ background: tintAt(j) }} />
                <span className="relative">{v.name}</span>
              </button>
            )
          })}
          {others > 0 && <span className="ml-auto text-[11px] text-muted">+{others} more intentions</span>}
        </div>
      )}
    </div>
  )
}
