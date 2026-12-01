"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, MoonStar } from "lucide-react"

import { saveReflection } from "@/app/(hub)/actions"
import { EASE } from "@/components/motion"

const PROMPTS = [
  { key: "keep", label: "Worth keeping", placeholder: "One thing from today you want to remember…" },
  { key: "letGo", label: "Letting go", placeholder: "Something you can set down tonight…" },
  { key: "thanks", label: "Thankful for", placeholder: "A person, a moment, a small grace…" },
] as const

type Key = (typeof PROMPTS)[number]["key"]

/**
 * Evening mode: three quiet lines instead of a blank page.
 * They're added to today's journal page, so the day's keepsakes stay together.
 */
export default function EveningReflection({ reflected, entryId }: { reflected: boolean; entryId: string | null }) {
  const [values, setValues] = useState<Record<Key, string>>({ keep: "", letGo: "", thanks: "" })
  const [done, setDone] = useState<string | null>(reflected ? entryId : null)
  const [again, setAgain] = useState(false)
  const [pending, start] = useTransition()
  const any = Object.values(values).some((v) => v.trim())

  const save = () =>
    start(async () => {
      const res = await saveReflection(values)
      if (res.ok) {
        setDone(res.id)
        setAgain(false)
        setValues({ keep: "", letGo: "", thanks: "" })
      }
    })

  const showForm = !done || again

  return (
    <div className="relative overflow-hidden p-6 md:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#8e96d4]/20 blur-3xl" />
      <p className="label relative flex items-center gap-2">
        <MoonStar className="h-3.5 w-3.5 text-[#8e96d4]" /> This evening
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {showForm ? (
          <motion.div key="form" className="relative" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }}>
            <p className="mt-4 font-serif text-2xl leading-snug text-ink md:text-[1.85rem]">What&apos;s worth keeping from today?</p>
            <div className="mt-5 space-y-3">
              {PROMPTS.map((p, i) => (
                <motion.label
                  key={p.key}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * i, duration: 0.4, ease: EASE }}
                  className="block rounded-xl border border-line bg-paper/50 px-3.5 py-2.5 transition-colors focus-within:border-[#8e96d4]/60 focus-within:bg-surface"
                >
                  <span className="label block">{p.label}</span>
                  <input
                    value={values[p.key]}
                    onChange={(e) => setValues((v) => ({ ...v, [p.key]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && any && (e.preventDefault(), save())}
                    placeholder={p.placeholder}
                    className="field-bare mt-0.5 bg-transparent font-serif text-lg text-ink outline-none placeholder:text-muted/60"
                  />
                </motion.label>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button type="button" onClick={save} disabled={pending || !any} className="press rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-soft disabled:opacity-40">
                {pending ? "Keeping…" : "Keep tonight"}
              </button>
              <Link href={done ? `/journal/${done}` : "/journal"} className="text-xs text-muted transition-colors hover:text-rose">
                {done ? "Open today's page" : "Or write a full page"} →
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div key="done" className="relative" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <motion.div
              className="mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#8e96d4]/15"
              initial={{ rotate: -30, scale: 0.6 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
            >
              <MoonStar className="h-6 w-6 text-[#8e96d4]" />
            </motion.div>
            <p className="mt-4 font-serif text-2xl text-ink">Kept. Today is safe in your journal.</p>
            <p className="mt-2 text-ink-soft">Rest well. Tomorrow will be waiting, and so will today.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link href={`/journal/${done}`} className="press group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-soft">
                Read today&apos;s page <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <button type="button" onClick={() => setAgain(true)} className="text-xs text-muted transition-colors hover:text-rose">
                Add more
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
