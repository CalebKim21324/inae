"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { BookOpenCheck, Check, HandHeart } from "lucide-react"

import { logReading } from "@/app/(hub)/actions"
import { SPRING } from "@/components/motion"

/**
 * Today's verse (rotating through the ones you've saved), who you're praying for,
 * and a one-line "what I read today" so the habit is two seconds away.
 */
export default function FaithCard({
  verse,
  showVerse,
  prayers,
  openPrayers,
  readToday,
}: {
  verse: { reference: string; text: string }
  showVerse: boolean
  prayers: { id: string; body: string }[]
  openPrayers: number
  readToday: string | null
}) {
  const [read, setRead] = useState(readToday)
  const [passage, setPassage] = useState("")
  const [pending, start] = useTransition()

  const log = () =>
    start(async () => {
      const res = await logReading(passage)
      if (res.ok) {
        setRead(passage.trim())
        setPassage("")
      }
    })

  return (
    <div className="flex h-full flex-col p-6">
      {showVerse && (
        <figure className="relative">
          <span aria-hidden className="absolute -left-1 -top-4 font-serif text-7xl leading-none text-rose/20">&ldquo;</span>
          <blockquote className="relative font-serif text-xl leading-relaxed text-ink-soft">{verse.text}</blockquote>
          <figcaption className="label mt-3">{verse.reference}</figcaption>
        </figure>
      )}

      <div className={`space-y-4 ${showVerse ? "mt-6 border-t border-line pt-5" : ""}`}>
        <div>
          <div className="flex items-center justify-between">
            <p className="label flex items-center gap-2">
              <HandHeart className="h-3.5 w-3.5 text-rose" /> Praying for
            </p>
            <Link href="/faith" className="text-xs text-muted transition-colors hover:text-rose">
              {openPrayers > prayers.length ? `+${openPrayers - prayers.length} more →` : "Faith →"}
            </Link>
          </div>
          {prayers.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              <Link href="/faith" className="hover:text-rose">
                Write down who or what you&apos;re carrying.
              </Link>
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {prayers.map((p) => (
                <li key={p.id} className="line-clamp-1 text-sm text-ink-soft">
                  · {p.body}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="label flex items-center gap-2">
            <BookOpenCheck className="h-3.5 w-3.5 text-sage" /> In the Word today
          </p>
          <AnimatePresence mode="wait" initial={false}>
            {read ? (
              <motion.p key="read" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-center gap-2 text-sm text-ink">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, stiffness: 600 }} className="flex h-5 w-5 items-center justify-center rounded-full bg-sage text-paper">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </motion.span>
                <span className="font-serif">{read}</span>
              </motion.p>
            ) : (
              <motion.div key="log" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 focus-within:border-sage/60">
                <input
                  value={passage}
                  onChange={(e) => setPassage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && passage.trim() && (e.preventDefault(), log())}
                  placeholder="What did you read? John 15…"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink outline-none placeholder:text-muted"
                />
                <button type="button" onClick={log} disabled={pending || !passage.trim()} className="press text-xs font-medium text-sage disabled:opacity-40">
                  Read
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
