"use client"

/* eslint-disable @next/next/no-img-element -- private, signed URLs; next/image adds nothing here */

import { useCallback, useEffect, useState, useTransition } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import { ChevronLeft, ChevronRight, Layers, Sparkles, Trash2, X } from "lucide-react"

import { deleteMoment, redrawMoment, updateMomentCaption } from "../actions"
import { shortDate } from "@/lib/dates"
import type { MomentArt } from "@/lib/art"
import type { MomentView } from "@/lib/types"
import MomentArtView from "@/components/moment-art"
import { EASE, SPRING } from "@/components/motion"

const monthOf = (day: string) => {
  const [y, m] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))
}

/** Masonry of moments grouped by month; tap one to open it full screen. */
export default function Gallery({ moments, openId }: { moments: MomentView[]; openId?: string }) {
  const [open, setOpen] = useState<string | null>(openId && moments.some((m) => m.id === openId) ? openId : null)
  const [gone, setGone] = useState<Set<string>>(new Set())
  const [drawn, setDrawn] = useState<Record<string, MomentArt>>({})
  const visible = moments.filter((m) => !gone.has(m.id)).map((m) => (drawn[m.id] ? { ...m, art: drawn[m.id] } : m))
  const current = visible.find((m) => m.id === open) ?? null

  const months = new Map<string, MomentView[]>()
  for (const m of visible) months.set(monthOf(m.moment_date), [...(months.get(monthOf(m.moment_date)) ?? []), m])

  if (visible.length === 0)
    return <p className="mt-6 text-center font-serif text-xl text-ink-soft">Your first moment is waiting. Even a small one counts.</p>

  return (
    <>
      <div className="space-y-10">
        {[...months.entries()].map(([month, list]) => (
          <section key={month}>
            <h2 className="label text-rose">{month}</h2>
            <div className="mt-4 columns-2 gap-3 md:columns-3 lg:columns-4">
              <AnimatePresence>
                {list.map((m, i) => (
                  <motion.button
                    key={m.id}
                    type="button"
                    layoutId={`moment-${m.id}`}
                    onClick={() => setOpen(m.id)}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.55, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
                    whileHover={{ y: -3 }}
                    className="card card-hover group mb-3 block w-full break-inside-avoid overflow-hidden text-left"
                  >
                    {m.photos[0] ? (
                      <div className="relative overflow-hidden">
                        <img
                          src={m.photos[0].url}
                          alt={m.caption ?? ""}
                          loading="lazy"
                          className="w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                        {m.photos.length > 1 && (
                          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-ink/55 px-2 py-0.5 text-[11px] text-paper backdrop-blur">
                            <Layers className="h-3 w-3" /> {m.photos.length}
                          </span>
                        )}
                      </div>
                    ) : m.art ? (
                      <MomentArtView art={m.art} seed={m.id} className="aspect-[4/3] w-full" />
                    ) : null}
                    <div className="px-3.5 py-3">
                      {m.caption && <p className="line-clamp-3 font-serif text-base leading-snug text-ink">{m.caption}</p>}
                      <p className="mt-1 text-[11px] text-muted">{shortDate(m.moment_date)}</p>
                    </div>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          </section>
        ))}
      </div>

      <Lightbox
        moment={current}
        onClose={() => setOpen(null)}
        onRedrawn={(id, art) => setDrawn((d) => ({ ...d, [id]: art }))}
        onDeleted={(id) => {
          setGone((s) => new Set(s).add(id))
          setOpen(null)
        }}
      />
    </>
  )
}

function Lightbox({
  moment,
  onClose,
  onDeleted,
  onRedrawn,
}: {
  moment: MomentView | null
  onClose: () => void
  onDeleted: (id: string) => void
  onRedrawn: (id: string, art: MomentArt) => void
}) {
  const [drawing, setDrawing] = useState(false)
  const [attempt, setAttempt] = useState(1)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(0)
  const [caption, setCaption] = useState("")
  const [pending, start] = useTransition()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    setIndex(0)
    setCaption(moment?.caption ?? "")
  }, [moment?.id, moment?.caption])

  const count = moment?.photos.length ?? 0
  const go = useCallback(
    (step: number) => {
      if (count < 2) return
      setDir(step)
      setIndex((i) => (i + step + count) % count)
    },
    [count],
  )

  useEffect(() => {
    if (!moment) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") go(1)
      if (e.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [moment, onClose, go])

  const saveCaption = () => {
    if (!moment || caption === (moment.caption ?? "")) return
    start(() => updateMomentCaption(moment.id, caption))
  }

  if (!mounted) return null
  return createPortal(
    <AnimatePresence>
      {moment && (
        <motion.div
          key="lightbox"
          className="fixed inset-0 z-50 flex items-center justify-center bg-paper/80 p-3 backdrop-blur-xl md:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
        >
          <motion.div
            layoutId={`moment-${moment.id}`}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-lift"
          >
            {count === 0 && moment.art && (
              <div className="relative">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${moment.art.main}${moment.art.companions.join("")}${moment.art.palette}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.02 }}
                    transition={{ duration: 0.45, ease: EASE }}
                  >
                    <MomentArtView art={moment.art} seed={moment.id} className="aspect-[4/3] max-h-[60vh] w-full" />
                  </motion.div>
                </AnimatePresence>
                <button
                  type="button"
                  disabled={drawing}
                  onClick={async () => {
                    setDrawing(true)
                    const res = await redrawMoment(moment.id, attempt)
                    setAttempt((a) => a + 1)
                    if (res.ok) onRedrawn(moment.id, res.art)
                    setDrawing(false)
                  }}
                  className="press absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-surface/85 px-3 py-1.5 text-xs text-ink shadow-soft backdrop-blur disabled:opacity-60"
                >
                  <Sparkles className={`h-3.5 w-3.5 text-rose ${drawing ? "animate-spin" : ""}`} />
                  {drawing ? "Drawing…" : "Draw again"}
                </button>
              </div>
            )}
            {count > 0 && (
              <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-raised">
                <AnimatePresence initial={false} custom={dir} mode="popLayout">
                  <motion.img
                    key={moment.photos[index].path}
                    src={moment.photos[index].url}
                    alt={moment.caption ?? ""}
                    custom={dir}
                    initial={{ opacity: 0, x: dir * 60 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: dir * -60 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    drag={count > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.4}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -60) go(1)
                      else if (info.offset.x > 60) go(-1)
                    }}
                    className="max-h-[70vh] w-full touch-pan-y select-none object-contain"
                    draggable={false}
                  />
                </AnimatePresence>
                {count > 1 && (
                  <>
                    <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="press absolute left-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/80 text-ink shadow-soft backdrop-blur">
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => go(1)} aria-label="Next photo" className="press absolute right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/80 text-ink shadow-soft backdrop-blur">
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-3 flex gap-1.5">
                      {moment.photos.map((p, i) => (
                        <motion.span key={p.path} animate={{ width: i === index ? 18 : 6, opacity: i === index ? 1 : 0.5 }} transition={SPRING} className="h-1.5 rounded-full bg-paper" />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="flex items-start gap-3 p-5">
              <div className="min-w-0 flex-1">
                <p className="label text-rose">{shortDate(moment.moment_date)}</p>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  onBlur={saveCaption}
                  rows={caption.length > 80 ? 3 : 1}
                  placeholder="Add a line…"
                  className="mt-2 w-full resize-none bg-transparent font-serif text-xl leading-snug text-ink outline-none placeholder:text-muted/60"
                />
                {pending && <p className="text-[11px] text-muted">Saving…</p>}
              </div>
              <button
                type="button"
                aria-label="Delete moment"
                title="Delete"
                onClick={() => {
                  if (!confirm("Delete this moment and its photos? This can't be undone.")) return
                  const id = moment.id
                  onDeleted(id)
                  void deleteMoment(id)
                }}
                className="press flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-rose-soft hover:text-rose"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Close" onClick={onClose} className="press flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
