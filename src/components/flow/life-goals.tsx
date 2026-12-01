"use client"

import Link from "next/link"
import { motion } from "motion/react"
import { ArrowRight, ArrowUpRight } from "lucide-react"

import { tintAt } from "@/lib/values"

const EASE = [0.22, 1, 0.36, 1] as const

const until = (day: string) => {
  const now = new Date()
  const [y, m] = day.split("-").map(Number)
  const n = (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth())
  const month = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`))
  return { month, left: n <= 0 ? "this month" : n === 1 ? "next month" : n < 24 ? `${n} months` : `${Math.round(n / 12)} years` }
}

/**
 * What you're working toward (long-term goals), always in sight,
 * with the values underneath them. Each goal carries its value's colour.
 */
export default function LifeGoals({
  goals,
  values,
}: {
  goals: { id: string; title: string; valueId: string | null; why: string | null; next: string | null; due: string | null }[]
  values: { id: string; name: string; why: string | null }[]
}) {
  const tintOf = (valueId: string | null) => {
    const i = values.findIndex((v) => v.id === valueId)
    return i < 0 ? "var(--rose)" : tintAt(i)
  }

  return (
    <div>
      {goals.length === 0 ? (
        <Link href="/values" className="group block">
          <p className="font-serif text-3xl leading-snug text-ink-soft">What are you working toward?</p>
          <p className="mt-3 text-sm text-rose">A job, a home, a rhythm of rest… name them →</p>
        </Link>
      ) : (
        <ol className="divide-y divide-line/70">
          {goals.map((g, i) => (
            <motion.li
              key={g.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
            >
              <Link href="/values" className="group flex gap-5 py-5">
                <span className="mt-2.5 w-6 shrink-0 font-mono text-[11px] text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="relative mt-3.5 flex h-2.5 w-2.5 shrink-0">
                  <span className="breathe-slow absolute inset-0 rounded-full" style={{ background: tintOf(g.valueId), animationDelay: `${i * 0.6}s` }} />
                </span>
                <span className="min-w-0 flex-1 transition-transform duration-500 group-hover:translate-x-1">
                  <span className="flex items-start justify-between gap-4">
                    <span className="font-serif text-2xl leading-snug text-ink md:text-[1.7rem]">{g.title}</span>
                    {g.due && (
                      <span className="mt-1.5 shrink-0 text-right">
                        <span className="block font-serif text-lg leading-none text-sage">{until(g.due).left}</span>
                        <span className="mt-1 block text-[10px] uppercase tracking-wider text-muted">by {until(g.due).month}</span>
                      </span>
                    )}
                  </span>
                  {g.why && <span className="mt-1.5 block text-ink-soft">{g.why}</span>}
                  {g.next && (
                    <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-rose-soft/70 px-3 py-1 text-xs text-ink">
                      <ArrowRight className="h-3 w-3 text-rose" /> Next: {g.next}
                    </span>
                  )}
                </span>
                <ArrowUpRight className="mt-2 h-4 w-4 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
            </motion.li>
          ))}
        </ol>
      )}

      {values.length > 0 && (
        <div className="mt-10">
          <p className="label">Living by</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {values.map((v, i) => (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.15 + i * 0.07 }}
                className="relative overflow-hidden rounded-2xl p-4 pl-5"
                style={{ background: `color-mix(in oklab, ${tintAt(i)} 11%, transparent)` }}
              >
                <span className="absolute inset-y-3 left-0 w-1 rounded-full" style={{ background: tintAt(i) }} />
                <p className="font-serif text-2xl leading-tight text-ink">{v.name}</p>
                {v.why && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{v.why}</p>}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
