import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { MOODS, type Entry } from "@/lib/types"
import { newEntry } from "../actions"

export const metadata: Metadata = { title: "Journal" }
export const dynamic = "force-dynamic"

const monthOf = (day: string) => {
  const [y, m] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))
}
const dayLabel = (day: string) => {
  const [y, m, d] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)))
}
const firstLine = (body: string) => body.split("\n").find((l) => l.trim())?.trim() ?? ""

export default async function JournalPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("entries")
    .select("id, entry_date, title, body, mood")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const entries = (data ?? []) as Pick<Entry, "id" | "entry_date" | "title" | "body" | "mood">[]

  // Group by month, newest first.
  const months = new Map<string, typeof entries>()
  for (const e of entries) {
    const key = monthOf(e.entry_date)
    months.set(key, [...(months.get(key) ?? []), e])
  }

  return (
    <div>
      <div className="rise flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{entries.length} pages</p>
          <h1 className="mt-2 font-serif text-4xl text-ink">Journal</h1>
        </div>
        <form action={newEntry}>
          <button className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink transition-colors hover:border-rose/50">
            <Plus className="h-4 w-4" /> New entry
          </button>
        </form>
      </div>

      {entries.length === 0 ? (
        <p className="rise mt-16 text-center font-serif text-xl italic text-ink-soft">The first page is waiting. Start with today.</p>
      ) : (
        <div className="mt-10 space-y-10">
          {[...months.entries()].map(([month, list]) => (
            <section key={month} className="rise">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-rose">{month}</h2>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {list.map((e) => {
                  const line = firstLine(e.body)
                  return (
                    <li key={e.id}>
                      <Link href={`/journal/${e.id}`} className="group flex gap-5 py-4">
                        <span className="w-14 shrink-0 pt-1 text-xs text-muted">{dayLabel(e.entry_date)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-lg text-ink group-hover:text-rose">
                            {e.title || line || <span className="italic text-muted">Untitled</span>}
                          </span>
                          {e.title && line && <span className="mt-0.5 block truncate text-sm text-ink-soft">{line}</span>}
                        </span>
                        {e.mood && <span className="shrink-0 pt-1.5 text-xs text-muted">{MOODS[e.mood - 1]}</span>}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
