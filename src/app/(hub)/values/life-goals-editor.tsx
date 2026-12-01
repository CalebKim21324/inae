"use client"

import { useState, useTransition } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Check, Pencil, Plus, Wind, X } from "lucide-react"

import { addGoal, setGoalStatus, updateGoal } from "../actions"
import type { CoreValue, Goal, GoalStatus } from "@/lib/types"
import { tintAt } from "@/lib/values"
import { EASE, SPRING } from "@/components/motion"

const field = "w-full rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-muted/80 focus:border-rose/50"
const enter = (e: React.KeyboardEvent, go: () => void) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), go())

/** Starting points for the big things in life. Tapping one fills the title. */
const STARTERS = [
  { emoji: "💼", title: "A full-time job I'm proud of" },
  { emoji: "🏡", title: "A place of my own" },
  { emoji: "🚗", title: "My own car" },
  { emoji: "🏋️", title: "Work out consistently, 4× a week" },
  { emoji: "⚖️", title: "A balanced life: work, rest, people, God" },
  { emoji: "💞", title: "Someone to share life with" },
]

const monthLabel = (day: string) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`))
const monthsLeft = (day: string) => {
  const now = new Date()
  const [y, m] = day.split("-").map(Number)
  const n = (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth())
  return n <= 0 ? "this month" : n === 1 ? "next month" : n < 24 ? `in ${n} months` : `in ${Math.round(n / 12)} years`
}

type Draft = { title: string; note: string; next_step: string; due: string; value_id: string | null }
const empty: Draft = { title: "", note: "", next_step: "", due: "", value_id: null }
const fromGoal = (g: Goal): Draft => ({ title: g.title, note: g.note ?? "", next_step: g.next_step ?? "", due: g.due_on?.slice(0, 7) ?? "", value_id: g.value_id })
const toInput = (d: Draft) => ({ title: d.title, note: d.note, next_step: d.next_step, due_on: d.due ? `${d.due}-01` : null, value_id: d.value_id })

/** The form for one goal, with a hint under each box so it's clear what goes where. */
function GoalForm({ draft, setDraft, values, onSave, onCancel, saving, cta }: { draft: Draft; setDraft: (d: Draft) => void; values: CoreValue[]; onSave: () => void; onCancel?: () => void; saving: boolean; cta: string }) {
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [k]: e.target.value })
  return (
    <div className="space-y-4">
      <div>
        <input value={draft.title} onChange={set("title")} onKeyDown={(e) => enter(e, onSave)} placeholder="What are you working toward?" className="field-bare bg-transparent font-serif text-2xl text-ink outline-none placeholder:text-muted/50" />
        <p className="mt-1 text-[11px] text-muted">The big thing itself, in a few words. e.g. &ldquo;A full-time job I&apos;m proud of&rdquo;</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="label">Why it matters</span>
          <input value={draft.note} onChange={set("note")} placeholder="So I can provide, and build a life with peace" className={`${field} mt-1.5`} />
          <span className="mt-1 block text-[11px] text-muted">What it gives you, or who it&apos;s for. This is what you&apos;ll read on hard days.</span>
        </label>
        <label className="block">
          <span className="label">Next step</span>
          <input value={draft.next_step} onChange={set("next_step")} placeholder="Apply to 5 companies this week" className={`${field} mt-1.5`} />
          <span className="mt-1 block text-[11px] text-muted">One small, concrete thing you can do soon. Update it as you go.</span>
        </label>
        <label className="block">
          <span className="label">By when (optional)</span>
          <input type="month" value={draft.due} onChange={set("due")} className={`${field} mt-1.5`} />
          <span className="mt-1 block text-[11px] text-muted">A month to aim for. Today will count down to it.</span>
        </label>
        {values.length > 0 && (
          <div>
            <span className="label">Grows from</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {values.map((v, i) => {
                const on = draft.value_id === v.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, value_id: on ? null : v.id })}
                    className={`press inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${on ? "border-transparent bg-rose-soft text-ink" : "border-line text-muted hover:text-ink"}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: tintAt(i) }} />
                    {v.name}
                  </button>
                )
              })}
            </div>
            <span className="mt-1.5 block text-[11px] text-muted">The value this goal serves.</span>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="press px-3 text-xs text-muted hover:text-ink">
            Cancel
          </button>
        )}
        <button type="button" onClick={onSave} disabled={saving || !draft.title.trim()} className="press rounded-full bg-ink px-5 py-2 text-xs font-medium text-paper disabled:opacity-40">
          {cta}
        </button>
      </div>
    </div>
  )
}

/**
 * Long-term goals: the big things you're working toward (a job, a home, a rhythm, a person),
 * each with why it matters, the next step, and when you're aiming for. Today shows them all.
 */
export default function LifeGoalsEditor({ values, goals, setGoals }: { values: CoreValue[]; goals: Goal[]; setGoals: React.Dispatch<React.SetStateAction<Goal[]>> }) {
  const life = goals.filter((g) => g.horizon === "life")
  const open = life.filter((g) => g.status === "open")
  const reached = life.filter((g) => g.status === "done")
  const [adding, setAdding] = useState(open.length === 0)
  const [draft, setDraft] = useState<Draft>(empty)
  const [editing, setEditing] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<Draft>(empty)
  const [error, setError] = useState(false)
  const [pending, start] = useTransition()

  const tint = (id: string | null) => {
    const i = values.findIndex((v) => v.id === id)
    return i < 0 ? "var(--rose)" : tintAt(i)
  }

  const add = () =>
    start(async () => {
      setError(false)
      const res = await addGoal({ ...toInput(draft), horizon: "life" })
      if (!res.ok) return setError(true)
      setGoals((cur) => [res.goal as Goal, ...cur])
      setDraft(empty)
      setAdding(false)
    })

  const save = (id: string) =>
    start(async () => {
      setError(false)
      const res = await updateGoal(id, toInput(editDraft))
      if (!res.ok) return setError(true)
      setGoals((cur) => cur.map((g) => (g.id === id ? (res.goal as Goal) : g)))
      setEditing(null)
    })

  const mark = (g: Goal, status: GoalStatus) => {
    setGoals((cur) => cur.map((x) => (x.id === g.id ? { ...x, status } : x)))
    void setGoalStatus(g.id, status)
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="label text-rose">Working toward · {open.length}</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="press inline-flex items-center gap-1 text-xs text-muted hover:text-rose">
            <Plus className="h-3.5 w-3.5" /> Add a goal
          </button>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted">The big things in life you want to keep in sight. They live at the top of Today.</p>

      {error && <p className="mt-3 text-xs text-rose">Couldn&apos;t save. If you haven&apos;t yet, run supabase/migrations/0003_life_goals.sql in Supabase.</p>}

      <AnimatePresence initial={false}>
        {adding && (
          <motion.div key="add" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
            <div className="card mt-4 p-5 md:p-6">
              {!draft.title && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {STARTERS.filter((s) => !open.some((g) => g.title === s.title)).map((s) => (
                    <button key={s.title} type="button" onClick={() => setDraft({ ...draft, title: s.title })} className="press rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-soft hover:border-rose/40 hover:text-ink">
                      {s.emoji} {s.title}
                    </button>
                  ))}
                </div>
              )}
              <GoalForm draft={draft} setDraft={setDraft} values={values} onSave={add} onCancel={open.length ? () => setAdding(false) : undefined} saving={pending} cta="Keep this in sight" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ol className="mt-5 space-y-3">
        <AnimatePresence initial={false}>
          {open.map((g, i) => (
            <motion.li key={g.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={SPRING} className="card overflow-hidden">
              {editing === g.id ? (
                <div className="p-5 md:p-6">
                  <GoalForm draft={editDraft} setDraft={setEditDraft} values={values} onSave={() => save(g.id)} onCancel={() => setEditing(null)} saving={pending} cta="Save" />
                </div>
              ) : (
                <div className="group relative flex gap-4 p-5 md:p-6">
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: tint(g.value_id) }} />
                  <span className="mt-1.5 w-6 shrink-0 font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-2xl leading-snug text-ink">{g.title}</p>
                    {g.note && <p className="mt-1.5 text-ink-soft">{g.note}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                      {g.next_step && (
                        <span className="inline-flex items-center gap-1.5 text-ink">
                          <ArrowRight className="h-3.5 w-3.5 text-rose" /> {g.next_step}
                        </span>
                      )}
                      {g.due_on && (
                        <span className="text-muted">
                          by {monthLabel(g.due_on)} · <span className="text-sage">{monthsLeft(g.due_on)}</span>
                        </span>
                      )}
                      {g.value_id && <span className="text-muted">for {values.find((v) => v.id === g.value_id)?.name}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 opacity-60 transition-opacity group-hover:opacity-100 md:flex-row">
                    <button type="button" aria-label="Edit" onClick={() => {
                        setEditing(g.id)
                        setEditDraft(fromGoal(g))
                      }} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" aria-label="Reached it" title="Reached it" onClick={() => mark(g, "done")} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sage-soft hover:text-sage">
                      <Check className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label="Let it go" title="Let it go" onClick={() => mark(g, "let_go")} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
                      <Wind className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>

      {reached.length > 0 && (
        <div className="mt-6">
          <p className="label text-sage">Reached · {reached.length}</p>
          <ul className="mt-2 space-y-1.5">
            {reached.map((g) => (
              <li key={g.id} className="flex items-center gap-2 text-sm text-ink-soft">
                <Check className="h-3.5 w-3.5 text-sage" /> {g.title}
                <button type="button" aria-label="Not yet" onClick={() => mark(g, "open")} className="press ml-1 text-muted hover:text-ink">
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
