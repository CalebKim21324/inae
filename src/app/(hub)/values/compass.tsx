"use client"

import { useEffect, useState, useTransition } from "react"
import { AnimatePresence, LayoutGroup, motion, Reorder, useDragControls } from "motion/react"
import { Check, ChevronRight, GripVertical, Pencil, Plus, Trash2, Undo2, Wind, X } from "lucide-react"

import { addGoal, addValue, deleteGoal, deleteValue, reorderValues, setGoalStatus, updateValue } from "../actions"
import type { CoreValue, Goal, GoalHorizon, GoalStatus } from "@/lib/types"
import { VALUE_TINTS as TINTS } from "@/lib/values"
import { EASE, SPRING } from "@/components/motion"
import LifeGoalsEditor from "./life-goals-editor"

const tintOf = (values: CoreValue[], id: string | null) => {
  const i = values.findIndex((v) => v.id === id)
  return i < 0 ? null : TINTS[i % TINTS.length]
}

const HORIZONS: { value: GoalHorizon; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "season", label: "This season" },
  { value: "year", label: "This year" },
]

const field = "w-full rounded-lg border border-line bg-paper/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-rose/50"
const enter = (e: React.KeyboardEvent, go: () => void) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), go())

export default function Compass({ values: initialValues, goals: initialGoals }: { values: CoreValue[]; goals: Goal[] }) {
  const [values, setValues] = useState(initialValues)
  const [goals, setGoals] = useState(initialGoals)
  useEffect(() => setValues(initialValues), [initialValues])
  useEffect(() => setGoals(initialGoals), [initialGoals])

  return (
    <div className="space-y-14">
      <LifeGoalsEditor values={values} goals={goals} setGoals={setGoals} />
      <Values values={values} setValues={setValues} />
      <Intentions values={values} goals={goals} setGoals={setGoals} />
    </div>
  )
}

/* ── Values ──────────────────────────────────────────────────────────────── */

function Values({ values, setValues }: { values: CoreValue[]; setValues: (v: CoreValue[]) => void }) {
  const [adding, setAdding] = useState(values.length === 0)
  const [name, setName] = useState("")
  const [why, setWhy] = useState("")
  const [pending, start] = useTransition()

  const add = () =>
    start(async () => {
      const res = await addValue(name, why)
      if (res.ok) {
        setValues([...values, res.value as CoreValue])
        setName("")
        setWhy("")
        setAdding(false)
      }
    })

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="label text-rose">Core values · {values.length}</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="press inline-flex items-center gap-1 text-xs text-muted hover:text-rose">
            <Plus className="h-3.5 w-3.5" /> Add a value
          </button>
        )}
      </div>

      {values.length > 1 && <p className="mt-1 text-[11px] text-muted">Drag to put them in the order they matter to you.</p>}

      <Reorder.Group axis="y" values={values} onReorder={setValues} className="mt-4 space-y-3">
        {values.map((v, i) => (
          <ValueCard
            key={v.id}
            value={v}
            index={i}
            onDrop={() => reorderValues(values.map((x) => x.id))}
            onChange={(next) => setValues(values.map((x) => (x.id === v.id ? next : x)))}
            onDelete={() => {
              if (!confirm(`Remove "${v.name}"? Intentions tied to it stay.`)) return
              setValues(values.filter((x) => x.id !== v.id))
              void deleteValue(v.id)
            }}
          />
        ))}
      </Reorder.Group>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.div
            key="add"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-2 rounded-2xl border border-dashed border-rose/40 bg-rose-soft/30 p-4">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => enter(e, add)}
                placeholder={values.length ? "Another value…" : "A value you live by: Faith, Family, 정직, Kindness…"}
                className={`${field} font-serif text-lg`}
              />
              <textarea
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                rows={2}
                placeholder="Why it matters to you (optional)"
                className={`${field} resize-none`}
              />
              <div className="flex justify-end gap-2">
                {values.length > 0 && (
                  <button type="button" onClick={() => setAdding(false)} className="press px-2 text-xs text-muted hover:text-ink">
                    Cancel
                  </button>
                )}
                <button type="button" onClick={add} disabled={pending || !name.trim()} className="press rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-40">
                  Keep
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function ValueCard({
  value,
  index,
  onDrop,
  onChange,
  onDelete,
}: {
  value: CoreValue
  index: number
  onDrop: () => void
  onChange: (v: CoreValue) => void
  onDelete: () => void
}) {
  const controls = useDragControls()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(value.name)
  const [why, setWhy] = useState(value.why ?? "")
  const tint = TINTS[index % TINTS.length]

  const save = () => {
    if (!name.trim()) return
    onChange({ ...value, name: name.trim(), why: why.trim() || null })
    setEditing(false)
    void updateValue(value.id, name, why)
  }

  return (
    <Reorder.Item
      value={value}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileDrag={{ scale: 1.02, boxShadow: "var(--shadow-lift)" }}
      transition={SPRING}
      className="card group relative flex items-start gap-3 overflow-hidden p-5"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: tint }} />
      <button
        type="button"
        aria-label="Drag to reorder"
        onPointerDown={(e) => controls.start(e)}
        className="mt-1 cursor-grab touch-none text-muted/60 hover:text-ink active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
              <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => enter(e, save)} className={`${field} font-serif text-lg`} />
              <textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} placeholder="Why it matters to you" className={`${field} resize-none`} />
              <div className="flex justify-end gap-1">
                <button type="button" aria-label="Remove value" onClick={onDelete} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-rose-soft hover:text-rose">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Cancel" onClick={() => setEditing(false)} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
                  <X className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={save} className="press inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-paper">
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="font-serif text-2xl text-ink">{value.name}</p>
              {value.why && <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{value.why}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!editing && (
        <button
          type="button"
          aria-label="Edit value"
          onClick={() => setEditing(true)}
          className="press flex h-8 w-8 items-center justify-center rounded-full text-muted opacity-100 transition-opacity hover:bg-raised hover:text-ink md:opacity-0 md:group-hover:opacity-100"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </Reorder.Item>
  )
}

/* ── Intentions (goals) ──────────────────────────────────────────────────── */

function Intentions({ values, goals, setGoals }: { values: CoreValue[]; goals: Goal[]; setGoals: React.Dispatch<React.SetStateAction<Goal[]>> }) {
  const [horizon, setHorizon] = useState<GoalHorizon>("season")
  const [title, setTitle] = useState("")
  const [valueId, setValueId] = useState<string | null>(null)
  const [showRest, setShowRest] = useState(false)
  const [celebrate, setCelebrate] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const inHorizon = goals.filter((g) => g.horizon === horizon)
  const open = inHorizon.filter((g) => g.status === "open")
  const rest = inHorizon.filter((g) => g.status !== "open")
  const counts = Object.fromEntries(HORIZONS.map((h) => [h.value, goals.filter((g) => g.horizon === h.value && g.status === "open").length]))

  const add = () =>
    start(async () => {
      const res = await addGoal({ title, horizon, value_id: valueId })
      if (res.ok) {
        setGoals((cur) => [res.goal as Goal, ...cur])
        setTitle("")
      }
    })

  const mark = (g: Goal, status: GoalStatus) => {
    if (status === "done") {
      setCelebrate(g.id)
      setTimeout(() => setCelebrate(null), 900)
    }
    // Let the check animation play before the card moves.
    setTimeout(() => setGoals((cur) => cur.map((x) => (x.id === g.id ? { ...x, status } : x))), status === "done" ? 550 : 0)
    void setGoalStatus(g.id, status)
  }

  return (
    <section>
      <h2 className="label text-rose">Along the way</h2>
      <p className="mt-1 text-[11px] text-muted">Smaller intentions for this week, month, season or year. Finish them, or let them go; both are fine.</p>

      {/* horizon tabs */}
      <div className="mt-4 flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1">
        {HORIZONS.map((h) => {
          const on = h.value === horizon
          return (
            <button
              key={h.value}
              type="button"
              onClick={() => setHorizon(h.value)}
              className={`press relative flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${on ? "text-ink" : "text-muted hover:text-ink"}`}
            >
              {on && <motion.span layoutId="horizon-pill" transition={SPRING} className="absolute inset-0 rounded-full bg-rose-soft" />}
              <span className="relative">
                {h.label}
                {counts[h.value] > 0 && <span className="ml-1 text-muted">{counts[h.value]}</span>}
              </span>
            </button>
          )
        })}
      </div>

      {/* add */}
      <div className="card mt-4 p-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => enter(e, add)}
          placeholder={horizon === "life" ? "Something you're working toward: a job, a home, a rhythm…" : `An intention for ${HORIZONS.find((h) => h.value === horizon)!.label.toLowerCase()}…`}
          className="field-bare bg-transparent font-serif text-lg text-ink outline-none placeholder:text-muted/60"
        />
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {values.length > 0 && <span className="mr-1 text-[11px] text-muted">Grows from</span>}
          {values.map((v, i) => {
            const on = valueId === v.id
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setValueId(on ? null : v.id)}
                className={`press inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${on ? "border-transparent bg-rose-soft text-ink" : "border-line text-muted hover:text-ink"}`}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: TINTS[i % TINTS.length] }} />
                {v.name}
              </button>
            )
          })}
          <button type="button" onClick={add} disabled={pending || !title.trim()} className="press ml-auto rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-40">
            Hold this
          </button>
        </div>
      </div>

      {/* open */}
      <LayoutGroup>
        <ul className="relative mt-4 space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {open.map((g) => (
              <GoalRow key={g.id} goal={g} tint={tintOf(values, g.value_id)} valueName={values.find((v) => v.id === g.value_id)?.name} celebrating={celebrate === g.id} onMark={(s) => mark(g, s)} />
            ))}
          </AnimatePresence>
        </ul>
        <AnimatePresence initial={false}>
          {open.length === 0 && (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 text-sm text-muted">
              {horizon === "life" ? "What are you working toward?" : <>Nothing held for {HORIZONS.find((h) => h.value === horizon)!.label.toLowerCase()}. That&apos;s allowed too.</>}
            </motion.p>
          )}
        </AnimatePresence>

        {rest.length > 0 && (
          <div className="mt-6">
            <button type="button" onClick={() => setShowRest((v) => !v)} className="flex items-center gap-2 text-xs text-muted hover:text-ink">
              <motion.span animate={{ rotate: showRest ? 90 : 0 }} transition={SPRING}>
                <ChevronRight className="h-3.5 w-3.5" />
              </motion.span>
              {rest.filter((g) => g.status === "done").length} grown · {rest.filter((g) => g.status === "let_go").length} let go
            </button>
            <AnimatePresence initial={false}>
              {showRest && (
                <motion.ul
                  key="rest"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="relative mt-2 space-y-2 overflow-hidden"
                >
                  {rest.map((g) => (
                    <GoalRow
                      key={g.id}
                      goal={g}
                      tint={tintOf(values, g.value_id)}
                      valueName={values.find((v) => v.id === g.value_id)?.name}
                      onMark={(s) => mark(g, s)}
                      onDelete={() => {
                        setGoals((cur) => cur.filter((x) => x.id !== g.id))
                        void deleteGoal(g.id)
                      }}
                    />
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

function GoalRow({
  goal,
  tint,
  valueName,
  celebrating = false,
  onMark,
  onDelete,
}: {
  goal: Goal
  tint: string | null
  valueName?: string
  celebrating?: boolean
  onMark: (s: GoalStatus) => void
  onDelete?: () => void
}) {
  const done = goal.status === "done"
  const letGo = goal.status === "let_go"
  const checked = done || celebrating

  return (
    <motion.li
      layout
      layoutId={`goal-${goal.id}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 30, transition: { duration: 0.25 } }}
      transition={SPRING}
      className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 ${goal.status === "open" ? "border-line bg-surface shadow-soft" : "border-transparent bg-raised/50"}`}
    >
      <button
        type="button"
        aria-label={done ? "Mark as not done" : "Mark as grown"}
        onClick={() => onMark(done ? "open" : "done")}
        disabled={letGo}
        className="relative flex h-6 w-6 shrink-0 items-center justify-center"
      >
        <motion.span
          animate={{ scale: celebrating ? [1, 1.25, 1] : 1, backgroundColor: checked ? (tint ?? "var(--rose)") : "rgba(0,0,0,0)" }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: tint ?? "var(--rose)" }}
        />
        <AnimatePresence>
          {checked && (
            <motion.span key="c" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ ...SPRING, stiffness: 600 }} className="relative text-paper">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
        {celebrating && <Burst color={tint ?? "var(--rose)"} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`font-serif text-lg leading-snug transition-colors ${done ? "text-muted line-through decoration-1" : letGo ? "text-muted" : "text-ink"}`}>{goal.title}</p>
        {valueName && (
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: tint ?? undefined }} /> {valueName}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        {goal.status === "open" ? (
          <button type="button" title="Let it go" aria-label="Let it go" onClick={() => onMark("let_go")} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
            <Wind className="h-4 w-4" />
          </button>
        ) : (
          <>
            <button type="button" title="Hold it again" aria-label="Hold it again" onClick={() => onMark("open")} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
              <Undo2 className="h-4 w-4" />
            </button>
            {onDelete && (
              <button type="button" title="Delete" aria-label="Delete" onClick={onDelete} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-rose-soft hover:text-rose">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>
    </motion.li>
  )
}

/** A small burst of petals when an intention is marked grown. */
function Burst({ color }: { color: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full"
            style={{ background: i % 2 ? color : "var(--rose)" }}
            initial={{ x: "-50%", y: "-50%", scale: 1, opacity: 1 }}
            animate={{ x: `calc(-50% + ${Math.cos(angle) * 22}px)`, y: `calc(-50% + ${Math.sin(angle) * 22}px)`, scale: 0, opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          />
        )
      })}
    </span>
  )
}
