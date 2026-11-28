"use client"

import { useRef, useState, useTransition } from "react"

import { addThought } from "@/app/(hub)/actions"

/** One-line thought capture used on Today and Thoughts. */
export default function InlineCapture({ placeholder = "Jot something down…" }: { placeholder?: string }) {
  const [text, setText] = useState("")
  const [pending, start] = useTransition()
  const ref = useRef<HTMLInputElement>(null)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        start(async () => {
          const res = await addThought(text)
          if (res.ok) {
            setText("")
            ref.current?.focus()
          }
        })
      }}
      className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3 focus-within:border-rose/60"
    >
      <input
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted"
      />
      <button type="submit" disabled={pending || !text.trim()} className="text-xs font-medium text-rose disabled:opacity-40">
        Keep
      </button>
    </form>
  )
}
