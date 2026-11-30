"use client"

import { useEffect, useState, useTransition } from "react"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { BookOpenCheck, Check, ChevronRight, HandHeart, Plus, Sparkles, Trash2, Undo2, X } from "lucide-react"

import { addPrayer, addVerse, answerPrayer, deletePrayer, deleteReading, deleteVerse, logReading } from "../actions"
import { daysBetween, shiftDay, shortDate } from "@/lib/dates"
import type { Prayer, Reading, Verse } from "@/lib/types"
import { EASE, SPRING } from "@/components/motion"

const field = "w-full rounded-lg border border-line bg-paper/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-rose/50"
const enter = (e: React.KeyboardEvent, go: () => void) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), go())
const reveal = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.3, ease: EASE },
} as const

export default function Sanctuary(props: { today: string; verses: Verse[]; todaysVerseId: string; prayers: Prayer[]; readings: Reading[] }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Verses verses={props.verses} todaysVerseId={props.todaysVerseId} />
      </div>
      <div className="space-y-6 lg:col-span-5">
        <Prayers prayers={props.prayers} today={props.today} />
        <Readings readings={props.readings} today={props.today} />
      </div>
    </div>
  )
}

/* ── Verses ──────────────────────────────────────────────────────────────── */

function Verses({ verses: initial, todaysVerseId }: { verses: Verse[]; todaysVerseId: string }) {
  const [verses, setVerses] = useState(initial)
  useEffect(() => setVerses(initial), [initial])
  const [adding, setAdding] = useState(false)
  const [reference, setReference] = useState("")
  const [text, setText] = useState("")
  const [note, setNote] = useState("")
  const [pending, start] = useTransition()

  const save = () =>
    start(async () => {
      const res = await addVerse({ reference, text, note })
      if (res.ok) {
        setVerses((v) => [res.verse as Verse, ...v])
        setReference("")
        setText("")
        setNote("")
        setAdding(false)
      }
    })

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="label text-rose">Verses that held you · {verses.length}</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="press inline-flex items-center gap-1 text-xs text-muted hover:text-rose">
            <Plus className="h-3.5 w-3.5" /> Save a verse
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.div key="add" {...reveal} className="overflow-hidden">
            <div className="card mt-4 space-y-2 p-4">
              <input autoFocus value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference: Psalm 23:1 · ESV, 시편 23:1…" className={field} />
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="The words themselves" className={`${field} resize-none font-serif text-base`} />
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What it meant to you (optional)" className={field} />
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setAdding(false)} className="press px-2 text-xs text-muted hover:text-ink">
                  Cancel
                </button>
                <button type="button" onClick={save} disabled={pending || !reference.trim()} className="press rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-40">
                  Keep
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {verses.length === 0 && !adding && (
        <div className="card mt-4 p-6">
          <p className="font-serif text-xl leading-relaxed text-ink-soft">
            Save a verse that carried you, and it will come back to you on your home screen, one each day.
          </p>
        </div>
      )}

      <ul className="relative mt-4 space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
          {verses.map((v) => {
            const isToday = v.id === todaysVerseId
            return (
              <motion.li
                key={v.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={SPRING}
                className={`card group relative overflow-hidden p-6 ${isToday ? "border-rose/30" : ""}`}
              >
                {isToday && <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-rose-soft blur-3xl" />}
                <div className="relative flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="label flex items-center gap-2 text-rose">
                      {v.reference}
                      {isToday && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[9px] tracking-[0.15em]">today</span>}
                    </p>
                    {v.text && <p className="mt-3 whitespace-pre-wrap font-serif text-xl leading-relaxed text-ink">{v.text}</p>}
                    {v.note && <p className="mt-3 border-l-2 border-rose/30 pl-3 text-sm text-ink-soft">{v.note}</p>}
                    <p className="mt-3 text-[11px] text-muted">Saved {shortDate(v.saved_on)}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove verse"
                    onClick={() => {
                      if (!confirm(`Remove ${v.reference}?`)) return
                      setVerses((cur) => cur.filter((x) => x.id !== v.id))
                      void deleteVerse(v.id)
                    }}
                    className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted opacity-100 transition-opacity hover:bg-rose-soft hover:text-rose md:opacity-0 md:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </section>
  )
}

/* ── Prayers ─────────────────────────────────────────────────────────────── */

function Prayers({ prayers: initial, today }: { prayers: Prayer[]; today: string }) {
  const [prayers, setPrayers] = useState(initial)
  useEffect(() => setPrayers(initial), [initial])
  const [text, setText] = useState("")
  const [showAnswered, setShowAnswered] = useState(false)
  const [pending, start] = useTransition()
  const open = prayers.filter((p) => !p.answered_on)
  const answered = prayers.filter((p) => p.answered_on)

  const add = () =>
    start(async () => {
      const res = await addPrayer(text)
      if (res.ok) {
        setPrayers((cur) => [res.prayer as Prayer, ...cur])
        setText("")
      }
    })

  const answer = (p: Prayer, note: string) => {
    setPrayers((cur) => cur.map((x) => (x.id === p.id ? { ...x, answered_on: today, answer_note: note.trim() || null } : x)))
    void answerPrayer(p.id, note)
  }
  const reopen = (p: Prayer) => {
    setPrayers((cur) => cur.map((x) => (x.id === p.id ? { ...x, answered_on: null, answer_note: null } : x)))
    void answerPrayer(p.id, null)
  }
  const remove = (p: Prayer) => {
    if (!confirm("Remove this prayer?")) return
    setPrayers((cur) => cur.filter((x) => x.id !== p.id))
    void deletePrayer(p.id)
  }

  return (
    <section className="card p-5">
      <h2 className="label flex items-center gap-2 text-rose">
        <HandHeart className="h-3.5 w-3.5" /> Carrying in prayer · {open.length}
      </h2>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 transition-colors focus-within:border-rose/50 focus-within:bg-surface">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => enter(e, add)}
          placeholder="Bring something to God…"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted"
        />
        <button type="button" onClick={add} disabled={pending || !text.trim()} className="press text-xs font-medium text-rose disabled:opacity-40">
          Pray
        </button>
      </div>

      <LayoutGroup>
        <ul className="relative mt-3 space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {open.map((p) => (
              <PrayerRow key={p.id} prayer={p} today={today} onAnswer={(n) => answer(p, n)} onRemove={() => remove(p)} />
            ))}
          </AnimatePresence>
        </ul>
        {open.length === 0 && <p className="mt-3 text-sm text-muted">Nothing on your heart right now, or nothing written yet.</p>}

        {answered.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <button type="button" onClick={() => setShowAnswered((v) => !v)} className="flex items-center gap-2 text-xs text-muted hover:text-ink">
              <motion.span animate={{ rotate: showAnswered ? 90 : 0 }} transition={SPRING}>
                <ChevronRight className="h-3.5 w-3.5" />
              </motion.span>
              <Sparkles className="h-3.5 w-3.5 text-[#c4a77d]" /> {answered.length} answered
            </button>
            <AnimatePresence initial={false}>
              {showAnswered && (
                <motion.ul key="answered" {...reveal} className="relative space-y-2 overflow-hidden pt-3">
                  {answered.map((p) => (
                    <motion.li key={p.id} layout layoutId={`prayer-${p.id}`} transition={SPRING} className="group rounded-xl bg-[#c4a77d]/10 px-3 py-2.5">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-ink">{p.body}</p>
                          {p.answer_note && <p className="mt-1 font-serif text-sm text-ink-soft">{p.answer_note}</p>}
                          <p className="mt-1 text-[11px] text-muted">
                            Prayed {shortDate(p.prayed_on)} · answered {shortDate(p.answered_on!)}
                          </p>
                        </div>
                        <button type="button" title="Hold it again" aria-label="Hold it again" onClick={() => reopen(p)} className="press flex h-7 w-7 items-center justify-center rounded-full text-muted opacity-100 hover:bg-raised hover:text-ink md:opacity-0 md:group-hover:opacity-100">
                          <Undo2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}
      </LayoutGroup>
    </section>
  )
}

function PrayerRow({ prayer, today, onAnswer, onRemove }: { prayer: Prayer; today: string; onAnswer: (note: string) => void; onRemove: () => void }) {
  const [answering, setAnswering] = useState(false)
  const [note, setNote] = useState("")
  const days = daysBetween(prayer.prayed_on, today)

  return (
    <motion.li
      layout
      layoutId={`prayer-${prayer.id}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
      transition={SPRING}
      className="group rounded-xl border border-line bg-surface px-3 py-2.5"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{prayer.body}</p>
          <p className="mt-1 text-[11px] text-muted">{days === 0 ? "Today" : `Carrying for ${days} ${days === 1 ? "day" : "days"}`}</p>
        </div>
        {!answering && (
          <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
            <button type="button" onClick={() => setAnswering(true)} className="press inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] text-muted hover:bg-[#c4a77d]/15 hover:text-ink">
              <Check className="h-3.5 w-3.5" /> Answered
            </button>
            <button type="button" aria-label="Remove prayer" onClick={onRemove} className="press flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-rose-soft hover:text-rose">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {answering && (
          <motion.div key="a" {...reveal} className="overflow-hidden">
            <div className="mt-2 flex items-center gap-2">
              <input
                autoFocus
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => enter(e, () => onAnswer(note))}
                placeholder="How was it answered? (optional)"
                className={`${field} py-1.5 text-xs`}
              />
              <button type="button" aria-label="Cancel" onClick={() => setAnswering(false)} className="press flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink">
                <X className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => onAnswer(note)} className="press shrink-0 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-paper">
                Thank you
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

/* ── Reading ─────────────────────────────────────────────────────────────── */

function Readings({ readings: initial, today }: { readings: Reading[]; today: string }) {
  const [readings, setReadings] = useState(initial)
  useEffect(() => setReadings(initial), [initial])
  const [passage, setPassage] = useState("")
  const [pending, start] = useTransition()
  const days = Array.from({ length: 28 }, (_, i) => shiftDay(today, { days: i - 27 }))
  const readDays = new Set(readings.map((r) => r.read_on))
  const count = days.filter((d) => readDays.has(d)).length

  const log = () =>
    start(async () => {
      const res = await logReading(passage)
      if (res.ok) {
        setReadings((cur) => [res.reading as Reading, ...cur])
        setPassage("")
      }
    })

  return (
    <section className="card p-5">
      <h2 className="label flex items-center gap-2 text-sage">
        <BookOpenCheck className="h-3.5 w-3.5" /> Reading
      </h2>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 transition-colors focus-within:border-sage/60 focus-within:bg-surface">
        <input
          value={passage}
          onChange={(e) => setPassage(e.target.value)}
          onKeyDown={(e) => enter(e, log)}
          placeholder="What did you read today? John 15, 요한복음 15장…"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted"
        />
        <button type="button" onClick={log} disabled={pending || !passage.trim()} className="press text-xs font-medium text-sage disabled:opacity-40">
          Read
        </button>
      </div>

      {/* the last four weeks, gently */}
      <div className="mt-4">
        <div className="grid grid-cols-14 gap-1">
          {days.map((d, i) => (
            <motion.span
              key={d}
              title={shortDate(d)}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING, delay: i * 0.012 }}
              className={`aspect-square rounded-[4px] ${readDays.has(d) ? "bg-sage" : "bg-line/60"} ${d === today ? "ring-1 ring-sage ring-offset-1 ring-offset-surface" : ""}`}
            />
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {count === 0 ? "The last four weeks. Any day is a good day to open it." : `${count} of the last 28 days in the Word.`}
        </p>
      </div>

      {readings.length > 0 && (
        <ul className="relative mt-4 space-y-1">
          <AnimatePresence initial={false} mode="popLayout">
            {readings.slice(0, 6).map((r) => (
              <motion.li key={r.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={SPRING} className="group flex items-center gap-3 py-1 text-sm">
                <span className="w-14 shrink-0 text-[11px] text-muted">{shortDate(r.read_on).replace(/, \d{4}$/, "")}</span>
                <span className="min-w-0 flex-1 truncate font-serif text-ink">{r.passage}</span>
                <button
                  type="button"
                  aria-label="Remove reading"
                  onClick={() => {
                    setReadings((cur) => cur.filter((x) => x.id !== r.id))
                    void deleteReading(r.id)
                  }}
                  className="press flex h-6 w-6 items-center justify-center rounded-full text-muted opacity-100 hover:text-rose md:opacity-0 md:group-hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  )
}
