"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, SpellCheck, Trash2, Undo2 } from "lucide-react"

import { checkSpacing, deleteEntry, saveEntry } from "../../actions"
import { longDate } from "@/lib/dates"
import { MOOD_COLORS, MOODS, type Entry } from "@/lib/types"
import type { Fix } from "@/lib/proofread"
import { EASE, SPRING } from "@/components/motion"
import ProofreadPanel, { applyFixes } from "./proofread-panel"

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
  const [fixes, setFixes] = useState<Fix[] | null>(null)
  const [checking, setChecking] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [undo, setUndo] = useState<string | null>(null)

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

  const check = async () => {
    setChecking(true)
    setNote(null)
    setFixes(null)
    const res = await checkSpacing(body)
    setChecking(false)
    if (res.ok) setFixes(res.fixes)
    else setNote(res.error)
  }

  const apply = (chosen: Fix[]) => {
    setUndo(body)
    setBody(applyFixes(body, chosen))
    setFixes((all) => (all ? all.filter((f) => !chosen.includes(f)) : all))
    schedule()
  }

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
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <Link href="/journal" className="inline-flex items-center gap-1.5 hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Journal
        </Link>
        <span className="ml-auto flex items-center gap-1">
          {undo !== null && (
            <button
              type="button"
              onClick={() => {
                setBody(undo)
                setUndo(null)
                schedule()
              }}
              className="press inline-flex items-center gap-1 rounded-full px-2.5 py-1 hover:bg-raised hover:text-ink"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo fixes
            </button>
          )}
          <button
            type="button"
            onClick={check}
            disabled={checking || !body.trim()}
            title="Fix Korean spacing (띄어쓰기) and spelling"
            className="press inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 hover:border-rose/40 hover:text-ink disabled:opacity-50"
          >
            <SpellCheck className={`h-3.5 w-3.5 text-rose ${checking ? "breathe" : ""}`} />
            {checking ? "Checking…" : "띄어쓰기"}
          </button>
        </span>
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

      <AnimatePresence>
        {fixes && (
          <ProofreadPanel
            key="fixes"
            fixes={fixes}
            onApply={apply}
            onSkip={(i) => setFixes((all) => all?.filter((_, j) => j !== i) ?? null)}
            onClose={() => setFixes(null)}
          />
        )}
      </AnimatePresence>
      {note && <p className="mt-3 text-xs text-rose">{note}</p>}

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
        className="field-bare mt-3 bg-transparent font-serif text-3xl text-ink outline-none placeholder:text-muted/50 md:text-4xl"
      />

      <textarea
        value={body}
        onChange={(e) => {
          setBody(e.target.value)
          schedule()
        }}
        onBlur={() => timer.current && void flush()}
        autoFocus={!entry.body}
        placeholder="Begin anywhere…"
        spellCheck
        className="prose-journal scroll-soft mt-6 h-[52dvh] min-h-48 w-full resize-none overflow-y-auto overscroll-contain rounded-2xl border border-line/70 bg-transparent px-5 py-4 outline-none transition-colors focus:border-rose/40 placeholder:text-muted/50 md:-mx-6 md:h-[60vh] md:w-[calc(100%+3rem)] md:px-6 md:py-5"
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
