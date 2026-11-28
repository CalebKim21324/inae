import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import type { Thought } from "@/lib/types"
import InlineCapture from "@/components/inline-capture"
import ThoughtItem from "./thought-item"

export const metadata: Metadata = { title: "Thoughts" }
export const dynamic = "force-dynamic"

export default async function ThoughtsPage() {
  const supabase = await createClient()
  const { data } = await supabase.from("thoughts").select("*").neq("status", "archived").order("created_at", { ascending: false })
  const thoughts = (data ?? []) as Thought[]
  const inbox = thoughts.filter((t) => t.status === "inbox")
  const kept = thoughts.filter((t) => t.status === "kept")

  return (
    <div>
      <div className="rise">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Whatever is lingering</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Thoughts</h1>
        <p className="mt-2 text-sm text-ink-soft">Write them down so they stop circling. Keep the ones that matter; let the rest go.</p>
      </div>

      <div className="rise mt-8">
        <InlineCapture placeholder="What's on your mind?" />
      </div>

      <section className="rise mt-10">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-rose">Lingering · {inbox.length}</h2>
        {inbox.length === 0 ? (
          <p className="mt-4 text-sm text-muted">A clear mind. Nothing waiting.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {inbox.map((t) => (
              <ThoughtItem key={t.id} thought={t} />
            ))}
          </ul>
        )}
      </section>

      {kept.length > 0 && (
        <section className="rise mt-12">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Kept · {kept.length}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {kept.map((t) => (
              <ThoughtItem key={t.id} thought={t} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
