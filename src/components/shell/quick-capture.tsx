"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Check, Feather, ImagePlus } from "lucide-react"

import { addThought } from "@/app/(hub)/actions"
import { EASE, SPRING } from "@/components/motion"

const OPEN_EVENT = "inae:capture"

/** Open the capture sheet from anywhere (sidebar button, mobile + button). */
export function openCapture() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

/**
 * Two-second capture: Ctrl/⌘K (or the + button) → type → Enter.
 * Saves to Thoughts, to be sorted later. Shift+Enter for a new line.
 * A bottom sheet on phones, a floating card on desktop.
 */
export default function QuickCapture() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [saved, setSaved] = useState(false)
  const [pending, start] = useTransition()
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((v) => !v)
      }
      if (e.key === "Escape") setOpen(false)
    }
    const onOpen = () => setOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(OPEN_EVENT, onOpen)
    }
  }, [])

  useEffect(() => {
    if (open) setTimeout(() => ref.current?.focus(), 60)
  }, [open])

  const save = () =>
    start(async () => {
      const res = await addThought(text)
      if (res.ok) {
        setText("")
        setSaved(true)
        setTimeout(() => {
          setOpen(false)
          setSaved(false)
        }, 850)
      }
    })

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="capture"
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/25 backdrop-blur-[3px] md:items-start md:px-4 md:pt-[18vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="w-full max-w-lg rounded-t-3xl border border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lift md:rounded-2xl md:pb-5"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98, transition: { duration: 0.2, ease: EASE } }}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" />
            <div className="flex h-5 items-center gap-2 text-xs text-muted">
              <AnimatePresence mode="wait" initial={false}>
                {saved ? (
                  <motion.span key="saved" className="flex items-center gap-2 text-sage" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, stiffness: 600 }}>
                      <Check className="h-3.5 w-3.5" />
                    </motion.span>
                    Kept. It&apos;s in Thoughts.
                  </motion.span>
                ) : (
                  <motion.span key="ask" className="flex items-center gap-2" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <Feather className="h-3.5 w-3.5 text-rose" /> What&apos;s on your mind?
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <textarea
              ref={ref}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && text.trim()) {
                  e.preventDefault()
                  save()
                }
              }}
              rows={3}
              placeholder="Anything. A feeling, an idea, a line you heard…"
              className="field-bare scroll-soft mt-2 max-h-[40dvh] resize-none bg-transparent font-serif text-lg text-ink outline-none placeholder:text-muted/70"
            />
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
              <Link href="/moments" onClick={() => setOpen(false)} className="press inline-flex items-center gap-1.5 hover:text-ink">
                <ImagePlus className="h-3.5 w-3.5" /> Save a moment instead
              </Link>
              <div className="flex items-center gap-3">
                <span className="hidden md:inline">Enter to keep · Esc to close</span>
                <button
                  type="button"
                  onClick={save}
                  disabled={pending || !text.trim()}
                  className="press rounded-full bg-ink px-4 py-1.5 font-medium text-paper disabled:opacity-40"
                >
                  {pending ? "Keeping…" : "Keep"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
