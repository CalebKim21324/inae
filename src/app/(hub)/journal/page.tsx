import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { MOOD_COLORS, MOODS, type Entry } from "@/lib/types"
import { InView, Item, Stagger } from "@/components/motion"
import PendingButton from "@/components/pending-button"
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
    <Stagger className="mx-auto max-w-3xl">
      <Item className="flex items-end justify-between gap-4">
        <div>
          <p className="label">{entries.length} {entries.length === 1 ? "page" : "pages"}</p>
          <h1 className="mt-2 font-serif text-4xl text-ink">Journal</h1>
        </div>
        <form action={newEntry}>
          <PendingButton className="press inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink shadow-soft hover:border-rose/40">
            <Plus className="h-4 w-4 text-rose" /> New entry
          </PendingButton>
        </form>
      </Item>

      {entries.length === 0 ? (
        <Item>
          <p className="mt-16 text-center font-serif text-xl text-ink-soft">The first page is waiting. Start with today.</p>
        </Item>
      ) : (
        <Item className="mt-10 space-y-10">
          {[...months.entries()].map(([month, list]) => (
            <InView key={month}>
              <h2 className="label text-rose">{month}</h2>
              <ul className="mt-3 space-y-1">
                {list.map((e) => {
                  const line = firstLine(e.body)
                  return (
                    <li key={e.id}>
                      <Link
                        href={`/journal/${e.id}`}
                        className="group relative flex gap-5 rounded-2xl px-3 py-3.5 transition-colors hover:bg-surface hover:shadow-soft md:-mx-3"
                      >
                        <span className="w-14 shrink-0 pt-1 text-xs text-muted">{dayLabel(e.entry_date)}</span>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate font-serif text-lg transition-colors group-hover:text-rose ${e.title || line ? "text-ink" : "text-muted"}`}>
                            {e.title || line || "Untitled"}
                          </span>
                          {e.title && line && <span className="mt-0.5 block truncate text-sm text-ink-soft">{line}</span>}
                        </span>
                        {e.mood && (
                          <span className="hidden shrink-0 items-center gap-1.5 pt-1.5 text-xs text-muted sm:flex">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: MOOD_COLORS[e.mood - 1] }} />
                            {MOODS[e.mood - 1]}
                          </span>
                        )}
                        <ArrowUpRight className="mt-1.5 h-4 w-4 shrink-0 -translate-x-1 text-rose opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </InView>
          ))}
        </Item>
      )}
    </Stagger>
  )
}
