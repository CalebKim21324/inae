import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import type { CoreValue, Goal } from "@/lib/types"
import { Item, Stagger } from "@/components/motion"
import Compass from "./compass"

export const metadata: Metadata = { title: "Values" }
export const dynamic = "force-dynamic"

export default async function ValuesPage() {
  const supabase = await createClient()
  const [valuesRes, goalsRes] = await Promise.all([
    supabase.from("core_values").select("*").order("position"),
    supabase.from("goals").select("*").order("created_at", { ascending: false }),
  ])

  return (
    <Stagger className="mx-auto max-w-3xl">
      <Item>
        <p className="label">What you live by</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Values</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Name what matters, and hold a few gentle intentions that grow from it. Nothing here is a to-do list.
        </p>
      </Item>
      <Item className="mt-8">
        <Compass values={(valuesRes.data ?? []) as CoreValue[]} goals={(goalsRes.data ?? []) as Goal[]} />
      </Item>
    </Stagger>
  )
}
