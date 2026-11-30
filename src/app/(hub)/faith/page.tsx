import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import { isoDay, shiftDay } from "@/lib/dates"
import { verseOfDay } from "@/lib/faith"
import type { Prayer, Reading, Verse } from "@/lib/types"
import { Item, Stagger } from "@/components/motion"
import Sanctuary from "./sanctuary"

export const metadata: Metadata = { title: "Faith" }
export const dynamic = "force-dynamic"

export default async function FaithPage() {
  const supabase = await createClient()
  const today = isoDay()
  const [versesRes, prayersRes, readingsRes] = await Promise.all([
    supabase.from("verses").select("*").order("saved_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("prayers").select("*").order("prayed_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("readings").select("*").gte("read_on", shiftDay(today, { days: -89 })).order("read_on", { ascending: false }).order("created_at", { ascending: false }),
  ])
  const verses = (versesRes.data ?? []) as Verse[]

  return (
    <Stagger className="mx-auto max-w-5xl">
      <Item className="max-w-3xl">
        <p className="label">인애 · steadfast love</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Faith</h1>
        <p className="mt-2 text-sm text-ink-soft">Words that held you, prayers you&apos;ve carried, and what you&apos;ve been reading. A quiet record of walking with God.</p>
      </Item>
      <Item className="mt-8">
        <Sanctuary
          today={today}
          verses={verses}
          todaysVerseId={verseOfDay(verses, today).id}
          prayers={(prayersRes.data ?? []) as Prayer[]}
          readings={(readingsRes.data ?? []) as Reading[]}
        />
      </Item>
    </Stagger>
  )
}
