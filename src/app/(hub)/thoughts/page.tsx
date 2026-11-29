import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import type { Thought } from "@/lib/types"
import InlineCapture from "@/components/inline-capture"
import { Item, Stagger } from "@/components/motion"
import Board from "./board"

export const metadata: Metadata = { title: "Thoughts" }
export const dynamic = "force-dynamic"

export default async function ThoughtsPage() {
  const supabase = await createClient()
  const { data } = await supabase.from("thoughts").select("*").neq("status", "archived").order("created_at", { ascending: false })

  return (
    <Stagger className="mx-auto max-w-3xl">
      <Item>
        <p className="label">Whatever is lingering</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Thoughts</h1>
        <p className="mt-2 text-sm text-ink-soft">Write them down so they stop circling. Keep the ones that matter; let the rest go.</p>
      </Item>
      <Item className="mt-8">
        <InlineCapture placeholder="What's on your mind?" />
      </Item>
      <Item>
        <Board thoughts={(data ?? []) as Thought[]} />
      </Item>
    </Stagger>
  )
}
