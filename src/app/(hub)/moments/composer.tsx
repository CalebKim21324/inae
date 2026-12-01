"use client"

/* eslint-disable @next/next/no-img-element -- private, signed/blob URLs; next/image adds nothing here */

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react"

import { addMoment } from "../actions"
import { createClient } from "@/lib/supabase/client"
import { SPRING } from "@/components/motion"

type Chosen = { id: string; file: File; preview: string }

const MAX_PHOTOS = 8

/** Phone photos are huge; resize to 2048px JPEG before upload. Falls back to the original. */
async function shrink(file: File): Promise<{ blob: Blob; ext: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
  if (!file.type.startsWith("image/") || file.type === "image/gif") return { blob: file, ext }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86))
    if (!blob || (scale === 1 && blob.size > file.size)) return { blob: file, ext }
    return { blob, ext: "jpg" }
  } catch {
    return { blob: file, ext }
  }
}

/** Add photos (tap, or drag onto it on desktop), a line, a day, and keep it. */
export default function Composer({ userId, today }: { userId: string; today: string }) {
  const [picks, setPicks] = useState<Chosen[]>([])
  const [caption, setCaption] = useState("")
  const [day, setDay] = useState(today)
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const picksRef = useRef(picks)
  picksRef.current = picks
  useEffect(() => () => picksRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), [])

  const add = (files: FileList | File[]) => {
    const images = [...files].filter((f) => f.type.startsWith("image/"))
    setPicks((cur) => [...cur, ...images.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }))].slice(0, MAX_PHOTOS))
    setError(null)
  }
  const remove = (id: string) =>
    setPicks((cur) => {
      const gone = cur.find((p) => p.id === id)
      if (gone) URL.revokeObjectURL(gone.preview)
      return cur.filter((p) => p.id !== id)
    })

  const save = async () => {
    if (!picks.length && !caption.trim()) return
    setError(null)
    try {
      const supabase = createClient()
      const paths: string[] = []
      for (const [i, p] of picks.entries()) {
        setProgress(picks.length > 1 ? `Uploading ${i + 1} of ${picks.length}…` : "Uploading…")
        const { blob, ext } = await shrink(p.file)
        const path = `${userId}/${crypto.randomUUID()}.${ext}`
        const { error } = await supabase.storage.from("moments").upload(path, blob, { contentType: blob.type || p.file.type, cacheControl: "31536000" })
        if (error) throw error
        paths.push(path)
      }
      setProgress(paths.length ? "Keeping…" : "Drawing a little picture…")
      const res = await addMoment({ caption, moment_date: day, photo_paths: paths })
      if (!res.ok) throw new Error("save failed")
      picks.forEach((p) => URL.revokeObjectURL(p.preview))
      setPicks([])
      setCaption("")
      setDay(today)
      setDone(true)
      setTimeout(() => setDone(false), 1800)
    } catch {
      setError("Couldn't save that moment. Check your connection and try again.")
    } finally {
      setProgress(null)
    }
  }

  const busy = progress !== null

  return (
    <motion.div
      layout
      transition={SPRING}
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        add(e.dataTransfer.files)
      }}
      className={`card p-4 transition-colors md:p-5 ${drag ? "border-rose bg-rose-soft/40" : ""}`}
    >
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && (add(e.target.files), (e.target.value = ""))} />

      <div className="flex flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {picks.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={SPRING}
              className="group relative h-20 w-20 overflow-hidden rounded-xl bg-raised md:h-24 md:w-24"
            >
              <img src={p.preview} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                aria-label="Remove photo"
                disabled={busy}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/60 text-paper opacity-100 backdrop-blur transition-opacity md:opacity-0 md:group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {picks.length < MAX_PHOTOS && (
          <motion.button
            layout
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            className={`flex items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm text-muted transition-colors hover:border-rose/50 hover:text-ink ${
              picks.length ? "h-20 w-20 md:h-24 md:w-24" : "h-28 w-full"
            }`}
          >
            <ImagePlus className="h-5 w-5 text-rose" />
            {!picks.length && (
              <span>
                Add photos <span className="text-muted/70">(optional)</span>
                <span className="hidden md:inline"> or drop them here</span>
              </span>
            )}
          </motion.button>
        )}
      </div>

      <input
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && !busy && void save()}
        placeholder={picks.length ? "A line to remember it by…" : "What happened? A line is enough…"}
        className="field-bare mt-3 bg-transparent font-serif text-xl text-ink outline-none placeholder:text-muted/60"
      />

      <AnimatePresence initial={false}>
        {!picks.length && caption.trim() && (
          <motion.p
            key="hint"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 flex items-center gap-1.5 overflow-hidden text-xs text-muted"
          >
            <Sparkles className="h-3 w-3 text-rose" /> No photo? Inae will draw a little scene from your words.
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <input
          type="date"
          value={day}
          max={today}
          onChange={(e) => setDay(e.target.value || today)}
          className="rounded-lg border border-line bg-paper/60 px-2.5 py-1.5 text-xs text-ink-soft outline-none focus:border-rose/50"
        />
        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait">
            {error ? (
              <motion.span key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs text-rose">
                {error}
              </motion.span>
            ) : progress ? (
              <motion.span key="prog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-xs text-muted">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> {progress}
              </motion.span>
            ) : done ? (
              <motion.span key="done" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-xs text-sage">
                <Check className="h-3.5 w-3.5" /> Kept
              </motion.span>
            ) : null}
          </AnimatePresence>
          <button
            type="button"
            onClick={save}
            disabled={busy || (!picks.length && !caption.trim())}
            className="press rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper disabled:opacity-40"
          >
            Keep this moment
          </button>
        </div>
      </div>
    </motion.div>
  )
}
