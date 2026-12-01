"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { BookMarked, Compass, Feather, HandHeart } from "lucide-react"

import { addPrayer } from "@/app/(hub)/actions"
import InlineCapture from "@/components/inline-capture"

type Verse = { id: string; reference: string; text: string; note: string | null }

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * What you carry: the verses that have held you (one comes forward each day),
 * what you're praying for (your goals are prayed for too, automatically),
 * and what's on your mind.
 */
export default function Carrying({
  verses,
  goals,
  prayers: initial,
  thoughts,
}: {
  verses: { today: Verse | null; others: Verse[]; count: number }
  goals: { id: string; title: string; next: string | null }[]
  prayers: { id: string; body: string }[]
  thoughts: { id: string; body: string }[]
}) {
  const [prayers, setPrayers] = useState(initial)
  const [text, setText] = useState("")
  const [pending, start] = useTransition()
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const extra = prayers.filter((p) => !goals.some((g) => same(g.title, p.body)))

  const pray = () =>
    start(async () => {
      const res = await addPrayer(text)
      if (res.ok) {
        setPrayers((cur) => [{ id: res.prayer.id as string, body: res.prayer.body as string }, ...cur])
        setText("")
      }
    })

  return (
    <div className="space-y-12">
      {/* verses that held you */}
      <div>
        <div className="flex items-center justify-between">
          <p className="label flex items-center gap-2">
            <BookMarked className="h-3.5 w-3.5 text-rose" /> Verses that held you{verses.count ? ` · ${verses.count}` : ""}
          </p>
          <Link href="/faith" className="text-xs text-muted transition-colors hover:text-rose">
            Save one →
          </Link>
        </div>
        {verses.today ? (
          <motion.figure className="relative mt-4" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }}>
            <span aria-hidden className="float-slow absolute -left-2 -top-6 font-serif text-7xl leading-none text-rose/25">&ldquo;</span>
            <blockquote className="relative font-serif text-2xl leading-relaxed text-ink">{verses.today.text}</blockquote>
            <figcaption className="label mt-3">{verses.today.reference}</figcaption>
            {verses.today.note && <p className="mt-3 border-l-2 border-rose/40 pl-3 text-sm text-ink-soft">{verses.today.note}</p>}
          </motion.figure>
        ) : (
          <Link href="/faith" className="mt-4 block font-serif text-xl text-ink-soft hover:text-rose">
            When a verse speaks to you in a sermon, keep it here.
          </Link>
        )}
        {verses.others.length > 0 && (
          <ul className="mt-5 space-y-3">
            {verses.others.map((v) => (
              <li key={v.id} className="text-sm text-ink-soft">
                <span className="line-clamp-2 font-serif text-base text-ink-soft">{v.text}</span>
                <span className="label mt-1 block">{v.reference}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* praying for */}
      <div>
        <div className="flex items-center justify-between">
          <p className="label flex items-center gap-2">
            <HandHeart className="h-3.5 w-3.5 text-rose" /> Praying for
          </p>
          <Link href="/faith" className="text-xs text-muted transition-colors hover:text-rose">
            All →
          </Link>
        </div>
        <ul className="mt-4 space-y-2.5">
          {goals.map((g, i) => (
            <motion.li
              key={g.id}
              className="flex items-start gap-3"
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.08 }}
            >
              <span className="breathe-slow mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose/70" style={{ animationDelay: `${i * 0.7}s` }} />
              <span className="min-w-0">
                <span className="font-serif text-lg text-ink">{g.title}</span>
                <span className="ml-2 inline-flex items-center gap-1 align-middle text-[10px] uppercase tracking-wider text-muted">
                  <Compass className="h-3 w-3" /> goal
                </span>
              </span>
            </motion.li>
          ))}
          <AnimatePresence initial={false}>
            {extra.map((p, i) => (
              <motion.li key={p.id} className="flex items-start gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE, delay: (goals.length + i) * 0.06 }}>
                <span className="breathe-slow mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage/80" />
                <span className="font-serif text-lg text-ink-soft">{p.body}</span>
              </motion.li>
            ))}
          </AnimatePresence>
          {goals.length + extra.length === 0 && <li className="text-sm text-muted">Who or what are you carrying to God?</li>}
        </ul>
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 transition-colors focus-within:border-rose/50">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && text.trim() && (e.preventDefault(), pray())}
            placeholder="Someone or something else…"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted"
          />
          <button type="button" onClick={pray} disabled={pending || !text.trim()} className="press text-xs font-medium text-rose disabled:opacity-40">
            Pray
          </button>
        </div>
      </div>

      {/* on your mind */}
      <div>
        <div className="flex items-center justify-between">
          <p className="label flex items-center gap-2">
            <Feather className="h-3.5 w-3.5 text-rose" /> On your mind
          </p>
          <Link href="/thoughts" className="text-xs text-muted transition-colors hover:text-rose">
            All →
          </Link>
        </div>
        <div className="mt-3">
          <InlineCapture />
        </div>
        {thoughts.length > 0 && (
          <ul className="mt-4 space-y-2">
            {thoughts.map((t) => (
              <li key={t.id} className="line-clamp-2 border-l-2 border-rose/30 pl-3 text-sm text-ink-soft">
                {t.body}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
