"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, Trash2 } from "lucide-react"

import { deleteEntry, saveEntry } from "../../actions"
import { longDate } from "@/lib/dates"
import { MOOD_COLORS, MOODS, type Entry } from "@/lib/types"
import { EASE, SPRING } from "@/components/motion"

type Status = "saved" | "saving" | "unsaved" | "error"

/**
 * Distraction-free writing. Autosaves ~0.8s after you stop typing, and on blur/leave.
 */
export default function Editor({ entry }: { entry: Entry }) {
  const [title, setTitle] = useState(entry.title ?? "")
  const [body, setBody] = useState(entry.body)
  const [mood, setMood] = useState<number | null>(entry.mood)
  const [status, setStatus] = useState<Status>("saved")
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef({ title, body, mood })
  latest.current = { title, body, mood }
  const area = useRef<HTMLTextAreaElement>(null)

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setStatus("saving")
    const { title, body, mood } = latest.current
    const res = await saveEntry(entry.id, { title: title.trim() || null, body, mood })
    setStatus(res.ok ? "saved" : "error")
  }

  const schedule = () => {
    setStatus("unsaved")
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(flush, 800)
  }

  // Grow the textarea with its content, like a real page.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [body])

  // Save anything pending when leaving the page or the tab.
  useEffect(() => {
    const onHide = () => timer.current && void flush()
    window.addEventListener("pagehide", onHide)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      window.removeEventListener("pagehide", onHide)
      document.removeEventListener("visibilitychange", onHide)
      if (timer.current) void flush()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const words = body.trim() ? body.trim().split(/\s+/).length : 0

  return (
    <motion.article className="mx-auto max-w-3xl" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <div className="flex items-center justify-between text-xs text-muted">
        <Link href="/journal" className="inline-flex items-center gap-1.5 hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Journal
        </Link>
        <span aria-live="polite" className="flex items-center gap-2">
          <span
            className={`h-1.5 w-1.5 rounded-full transition-colors duration-500 ${
              status === "saved" ? "bg-sage" : status === "error" ? "bg-rose" : "breathe bg-rose"
            }`}
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={status} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
              {status === "saving" ? "Saving…" : status === "unsaved" ? "Editing" : status === "error" ? "Couldn't save, will retry when you type" : "Saved"}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-rose">{longDate(entry.entry_date)}</p>
      {entry.prompt && <p className="mt-3 border-l-2 border-rose/40 pl-3 font-serif text-lg text-muted">{entry.prompt}</p>}

      <input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          schedule()
        }}
        onBlur={() => timer.current && void flush()}
        placeholder="Title (optional)"
        className="mt-4 w-full bg-transparent font-serif text-3xl text-ink outline-none placeholder:text-muted/50 md:text-4xl"
      />

      <textarea
        ref={area}
        value={body}
        onChange={(e) => {
          setBody(e.target.value)
          schedule()
        }}
        onBlur={() => timer.current && void flush()}
        autoFocus={!entry.body}
        placeholder="Begin anywhere…"
        className="prose-journal mt-6 min-h-[50vh] w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted/50"
      />

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted">Feeling</span>
          {MOODS.map((m, i) => {
            const value = i + 1
            const on = mood === value
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMood(on ? null : value)
                  schedule()
                }}
                className={`press relative flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                  on ? "border-transparent text-ink" : "border-line text-muted hover:text-ink"
                }`}
              >
                {on && <motion.span layoutId="mood-pill" transition={SPRING} className="absolute inset-0 rounded-full border border-rose/40 bg-rose-soft" />}
                <span className="relative h-1.5 w-1.5 rounded-full" style={{ background: MOOD_COLORS[i] }} />
                <span className="relative">{m}</span>
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span>{words} words</span>
          <button
            type="button"
            onClick={() => {
              if (confirm("Delete this page? This can't be undone.")) void deleteEntry(entry.id)
            }}
            className="press inline-flex items-center gap-1 hover:text-rose"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </footer>
    </motion.article>
  )
}
