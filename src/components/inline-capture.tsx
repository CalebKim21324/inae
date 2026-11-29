"use client"

import { useRef, useState, useTransition } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check } from "lucide-react"

import { addThought } from "@/app/(hub)/actions"
import { SPRING } from "@/components/motion"

/** One-line thought capture used on Today and Thoughts. */
export default function InlineCapture({ placeholder = "Jot something down…" }: { placeholder?: string }) {
  const [text, setText] = useState("")
  const [done, setDone] = useState(false)
  const [pending, start] = useTransition()
  const ref = useRef<HTMLInputElement>(null)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        start(async () => {
          const res = await addThought(text)
          if (res.ok) {
            setText("")
            setDone(true)
            setTimeout(() => setDone(false), 1200)
            ref.current?.focus()
          }
        })
      }}
      className="flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 transition-colors focus-within:border-rose/50 focus-within:bg-surface"
    >
      <input
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.nativeEvent.isComposing && e.preventDefault()}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted"
      />
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.span key="ok" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={SPRING} className="text-sage">
            <Check className="h-4 w-4" />
          </motion.span>
        ) : (
          <motion.button
            key="keep"
            type="submit"
            initial={{ opacity: 0 }}
            animate={{ opacity: pending || !text.trim() ? 0.4 : 1 }}
            exit={{ opacity: 0 }}
            disabled={pending || !text.trim()}
            className="press text-xs font-medium text-rose"
          >
            Keep
          </motion.button>
        )}
      </AnimatePresence>
    </form>
  )
}
