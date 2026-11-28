"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { Feather } from "lucide-react"

import { addThought } from "@/app/(hub)/actions"

const OPEN_EVENT = "inae:capture"

/** Open the capture sheet from anywhere (sidebar button, mobile + button). */
export function openCapture() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

/**
 * Two-second capture: Ctrl/⌘K (or the + button) → type → Enter.
 * Saves to Thoughts, to be sorted later. Shift+Enter for a new line.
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
    if (open) setTimeout(() => ref.current?.focus(), 30)
  }, [open])

  const save = () =>
    start(async () => {
      const res = await addThought(text)
      if (res.ok) {
        setText("")
        setSaved(true)
        setTimeout(() => {
          setSaved(false)
          setOpen(false)
        }, 700)
      }
    })

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/20 px-4 pt-[18vh] backdrop-blur-[2px]" onClick={() => setOpen(false)}>
      <div className="rise w-full max-w-lg rounded-2xl border border-line bg-surface p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="flex items-center gap-2 text-xs text-muted">
          <Feather className="h-3.5 w-3.5 text-rose" />
          {saved ? "Kept. It's in Thoughts." : "What's on your mind?"}
        </p>
        <textarea
          ref={ref}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && text.trim()) {
              e.preventDefault()
              save()
            }
          }}
          rows={3}
          placeholder="Anything. A feeling, an idea, a line you heard…"
          className="mt-3 w-full resize-none bg-transparent font-serif text-lg text-ink outline-none placeholder:text-muted/70"
        />
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>Enter to keep · Esc to close</span>
          <button
            type="button"
            onClick={save}
            disabled={pending || !text.trim()}
            className="rounded-lg bg-ink px-3 py-1.5 font-medium text-paper disabled:opacity-40"
          >
            Keep
          </button>
        </div>
      </div>
    </div>
  )
}
