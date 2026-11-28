"use client"

import { useTransition } from "react"
import { Archive, Bookmark, BookmarkCheck, Trash2 } from "lucide-react"

import { deleteThought, setThoughtStatus } from "../actions"
import type { Thought } from "@/lib/types"

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso))

/** One thought with quiet actions: keep, let go (archive), delete. */
export default function ThoughtItem({ thought }: { thought: Thought }) {
  const [pending, start] = useTransition()
  const kept = thought.status === "kept"
  const btn = "flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink"

  return (
    <li className={`group flex items-start gap-4 py-4 transition-opacity ${pending ? "opacity-40" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink">{thought.body}</p>
        <p className="mt-1 text-xs text-muted">{when(thought.created_at)}</p>
      </div>
      <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        <button
          type="button"
          title={kept ? "Move back to lingering" : "Keep"}
          aria-label={kept ? "Move back to lingering" : "Keep"}
          onClick={() => start(() => setThoughtStatus(thought.id, kept ? "inbox" : "kept"))}
          className={btn}
        >
          {kept ? <BookmarkCheck className="h-4 w-4 text-rose" /> : <Bookmark className="h-4 w-4" />}
        </button>
        <button
          type="button"
          title="Let it go (archive)"
          aria-label="Let it go"
          onClick={() => start(() => setThoughtStatus(thought.id, "archived"))}
          className={btn}
        >
          <Archive className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Delete"
          aria-label="Delete"
          onClick={() => {
            if (confirm("Delete this thought?")) start(() => deleteThought(thought.id))
          }}
          className={`${btn} hover:text-rose`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}
