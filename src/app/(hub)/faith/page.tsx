import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import { isoDay } from "@/lib/dates"
import { verseOfDay } from "@/lib/faith"
import { wordOfDay } from "@/lib/votd"
import type { Prayer, Verse } from "@/lib/types"
import { Item, Stagger } from "@/components/motion"
import Sanctuary from "./sanctuary"

export const metadata: Metadata = { title: "Faith" }
export const dynamic = "force-dynamic"

export default async function FaithPage() {
  const supabase = await createClient()
  const today = isoDay()
  const [versesRes, prayersRes, goalsRes] = await Promise.all([
    supabase.from("verses").select("*").order("saved_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("prayers").select("*").order("prayed_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("goals").select("id, title").eq("horizon", "life").eq("status", "open").order("created_at"),
  ])
  const verses = (versesRes.data ?? []) as Verse[]
  const word = await wordOfDay(verses, today)

  return (
    <Stagger className="mx-auto max-w-5xl">
      <Item className="max-w-3xl">
        <p className="label">인애 · steadfast love</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Faith</h1>
        <p className="mt-2 text-sm text-ink-soft">Words that held you, prayers you&apos;ve carried, and what you&apos;ve been reading. A quiet record of walking with God.</p>
      </Item>
      <Item className="mt-10">
        <figure className="relative max-w-3xl border-l-2 border-rose/40 py-1 pl-6">
          <p className="label text-rose">Word of the day</p>
          <blockquote className="mt-3 font-serif text-2xl leading-relaxed text-ink md:text-[1.7rem]">&ldquo;{word.text}&rdquo;</blockquote>
          <figcaption className="label mt-4">
            {word.link ? (
              <a href={word.link} target="_blank" rel="noreferrer" className="hover:text-rose">
                {word.reference} ↗
              </a>
            ) : (
              word.reference
            )}
          </figcaption>
        </figure>
      </Item>
      <Item className="mt-12">
        <Sanctuary
          today={today}
          verses={verses}
          todaysVerseId={verseOfDay(verses, today).id}
          prayers={(prayersRes.data ?? []) as Prayer[]}
          goals={goalsRes.data ?? []}
        />
      </Item>
    </Stagger>
  )
}
