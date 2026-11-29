"use client"

import { useState, useTransition } from "react"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { Archive, Bookmark, BookmarkCheck, Trash2 } from "lucide-react"

import { deleteThought, setThoughtStatus } from "../actions"
import type { Thought, ThoughtStatus } from "@/lib/types"
import { EASE, SPRING } from "@/components/motion"

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso))

/**
 * Lingering and Kept. Changes show instantly (optimistic) and the card glides
 * to its new place; the server catches up in the background.
 */
export default function Board({ thoughts }: { thoughts: Thought[] }) {
  const [overrides, setOverrides] = useState<Record<string, ThoughtStatus | "deleted">>({})
  const [, start] = useTransition()
  const list = thoughts.map((t) => ({ ...t, status: overrides[t.id] ?? t.status }))
  const inbox = list.filter((t) => t.status === "inbox")
  const kept = list.filter((t) => t.status === "kept")

  const move = (id: string, status: ThoughtStatus) => {
    setOverrides((o) => ({ ...o, [id]: status }))
    start(() => setThoughtStatus(id, status))
  }
  const remove = (id: string) => {
    if (!confirm("Delete this thought?")) return
    setOverrides((o) => ({ ...o, [id]: "deleted" }))
    start(() => deleteThought(id))
  }

  return (
    <LayoutGroup>
      <section className="mt-10">
        <h2 className="label text-rose">
          Lingering · <Count n={inbox.length} />
        </h2>
        <AnimatePresence initial={false}>
          {inbox.length === 0 && (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 text-sm text-muted">
              A clear mind. Nothing waiting.
            </motion.p>
          )}
        </AnimatePresence>
        <ul className="relative mt-3 space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {inbox.map((t) => (
              <Row key={t.id} thought={t} onKeep={() => move(t.id, "kept")} onLetGo={() => move(t.id, "archived")} onDelete={() => remove(t.id)} />
            ))}
          </AnimatePresence>
        </ul>
      </section>

      <AnimatePresence initial={false}>
        {kept.length > 0 && (
          <motion.section key="kept" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-12">
            <h2 className="label">
              Kept · <Count n={kept.length} />
            </h2>
            <ul className="relative mt-3 space-y-2">
              <AnimatePresence initial={false} mode="popLayout">
                {kept.map((t) => (
                  <Row key={t.id} thought={t} onKeep={() => move(t.id, "inbox")} onLetGo={() => move(t.id, "archived")} onDelete={() => remove(t.id)} />
                ))}
              </AnimatePresence>
            </ul>
          </motion.section>
        )}
      </AnimatePresence>
    </LayoutGroup>
  )
}

function Count({ n }: { n: number }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={n} className="inline-block" initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={SPRING}>
        {n}
      </motion.span>
    </AnimatePresence>
  )
}

function Row({ thought, onKeep, onLetGo, onDelete }: { thought: Omit<Thought, "status"> & { status: string }; onKeep: () => void; onLetGo: () => void; onDelete: () => void }) {
  const kept = thought.status === "kept"
  const btn = "press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink"

  return (
    <motion.li
      layout
      layoutId={thought.id}
      initial={{ opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.25, ease: EASE } }}
      transition={SPRING}
      className={`group flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
        kept ? "border-rose/25 bg-rose-soft/40" : "border-line bg-surface shadow-soft"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink">{thought.body}</p>
        <p className="mt-1 text-xs text-muted">{when(thought.created_at)}</p>
      </div>
      <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        <button type="button" title={kept ? "Move back to lingering" : "Keep"} aria-label={kept ? "Move back to lingering" : "Keep"} onClick={onKeep} className={btn}>
          {kept ? <BookmarkCheck className="h-4 w-4 text-rose" /> : <Bookmark className="h-4 w-4" />}
        </button>
        <button type="button" title="Let it go (archive)" aria-label="Let it go" onClick={onLetGo} className={btn}>
          <Archive className="h-4 w-4" />
        </button>
        <button type="button" title="Delete" aria-label="Delete" onClick={onDelete} className={`${btn} hover:!text-rose`}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.li>
  )
}
