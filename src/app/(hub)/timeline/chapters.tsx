"use client"

import { useState, useTransition } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react"

import { beginChapter, deleteChapter, updateChapter } from "../actions"
import { daysBetween, shortDate } from "@/lib/dates"
import type { Chapter } from "@/lib/types"
import { EASE, SPRING } from "@/components/motion"

const field = "w-full rounded-lg border border-line bg-paper/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-rose/50"
const reveal = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.35, ease: EASE },
} as const

/** Seasons of life: rename the one you're in, begin the next, look over the past ones. */
export default function Chapters({ chapters, today }: { chapters: Chapter[]; today: string }) {
  const current = chapters.find((c) => !c.ends_on) ?? null
  const past = chapters.filter((c) => c.ends_on)
  const [beginning, setBeginning] = useState(chapters.length === 0)
  const [showPast, setShowPast] = useState(false)

  return (
    <motion.div layout transition={SPRING} className="card overflow-hidden">
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="label">Chapters</p>
          {!beginning && (
            <button type="button" onClick={() => setBeginning(true)} className="press inline-flex items-center gap-1 text-xs text-muted hover:text-rose">
              <Plus className="h-3.5 w-3.5" /> Begin a new chapter
            </button>
          )}
        </div>

        {current ? <ChapterRow chapter={current} today={today} big /> : !beginning && <p className="mt-3 text-sm text-muted">No chapter open right now.</p>}

        <AnimatePresence initial={false}>
          {beginning && (
            <motion.div key="begin" {...reveal} className="overflow-hidden">
              <BeginForm today={today} hasCurrent={!!current} onDone={() => setBeginning(false)} cancellable={chapters.length > 0} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {past.length > 0 && (
        <div className="border-t border-line">
          <button type="button" onClick={() => setShowPast((v) => !v)} className="flex w-full items-center gap-2 px-5 py-3 text-xs text-muted hover:text-ink">
            <motion.span animate={{ rotate: showPast ? 90 : 0 }} transition={SPRING}>
              <ChevronRight className="h-3.5 w-3.5" />
            </motion.span>
            {past.length} past {past.length === 1 ? "chapter" : "chapters"}
          </button>
          <AnimatePresence initial={false}>
            {showPast && (
              <motion.ul key="past" {...reveal} className="overflow-hidden px-5">
                {past.map((c) => (
                  <li key={c.id} className="border-t border-line py-1 first:border-t-0">
                    <ChapterRow chapter={c} today={today} />
                  </li>
                ))}
                <li className="h-3" />
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}

function ChapterRow({ chapter, today, big = false }: { chapter: Chapter; today: string; big?: boolean }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(chapter.title)
  const [subtitle, setSubtitle] = useState(chapter.subtitle ?? "")
  const [start, setStart] = useState(chapter.starts_on)
  const [end, setEnd] = useState(chapter.ends_on ?? "")
  const [pending, run] = useTransition()
  const days = daysBetween(chapter.starts_on, chapter.ends_on ?? today) + 1

  const save = () =>
    run(async () => {
      const res = await updateChapter(chapter.id, { title, subtitle: subtitle || null, starts_on: start, ends_on: chapter.ends_on ? end || null : null })
      if (res.ok) setEditing(false)
    })

  return (
    <AnimatePresence mode="wait" initial={false}>
      {editing ? (
        <motion.div key="edit" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-3 space-y-2 pb-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className={`${field} font-serif text-lg`} />
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="A line about this season (optional)" className={field} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={`${field} w-auto`} />
            {chapter.ends_on && (
              <>
                → <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={`${field} w-auto`} />
              </>
            )}
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                title="Delete chapter"
                aria-label="Delete chapter"
                onClick={() => confirm("Delete this chapter? Its pages and moments stay.") && run(() => deleteChapter(chapter.id))}
                className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-rose-soft hover:text-rose"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Cancel" onClick={() => setEditing(false)} className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-raised hover:text-ink">
                <X className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={save} disabled={pending || !title.trim()} className="press inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 font-medium text-paper disabled:opacity-40">
                <Check className="h-3.5 w-3.5" /> Save
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div key="view" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="group flex items-start gap-3 py-2">
          <div className="min-w-0 flex-1">
            <p className={`font-serif text-ink ${big ? "mt-1 text-2xl" : "text-lg"}`}>{chapter.title}</p>
            {chapter.subtitle && <p className="mt-0.5 text-sm text-ink-soft">{chapter.subtitle}</p>}
            <p className="mt-1 text-xs text-muted">
              {shortDate(chapter.starts_on)} → {chapter.ends_on ? shortDate(chapter.ends_on) : "now"} ·{" "}
              {big && !chapter.ends_on ? <span className="text-rose">day {days}</span> : `${days} days`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Edit chapter"
            onClick={() => setEditing(true)}
            className="press mt-1 flex h-8 w-8 items-center justify-center rounded-full text-muted opacity-100 transition-opacity hover:bg-raised hover:text-ink md:opacity-0 md:group-hover:opacity-100"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function BeginForm({ today, hasCurrent, onDone, cancellable }: { today: string; hasCurrent: boolean; onDone: () => void; cancellable: boolean }) {
  const [pending, run] = useTransition()
  return (
    <form
      action={(fd) =>
        run(async () => {
          const res = await beginChapter(fd)
          if (res.ok) onDone()
        })
      }
      className="mt-4 space-y-2 rounded-xl border border-dashed border-rose/40 bg-rose-soft/30 p-4"
    >
      <p className="text-xs text-ink-soft">{hasCurrent ? "The chapter you're in will close the day before this one begins." : "Name the season you're in."}</p>
      <input name="title" required placeholder="Senior Year · Fall 2026" className={`${field} font-serif text-lg`} />
      <input name="subtitle" placeholder="A line about it (optional)" className={field} />
      <div className="flex flex-wrap items-center gap-2">
        <input name="starts_on" type="date" defaultValue={today} required className={`${field} w-auto text-xs`} />
        <div className="ml-auto flex items-center gap-2">
          {cancellable && (
            <button type="button" onClick={onDone} className="press px-2 text-xs text-muted hover:text-ink">
              Cancel
            </button>
          )}
          <button disabled={pending} className="press rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-40">
            Begin
          </button>
        </div>
      </div>
    </form>
  )
}
