import type { Metadata } from "next"

import { createClient } from "@/lib/supabase/server"
import { withPhotoUrls } from "@/lib/moments"
import { isoDay } from "@/lib/dates"
import type { Moment } from "@/lib/types"
import { Item, Stagger } from "@/components/motion"
import Composer from "./composer"
import Gallery from "./gallery"

export const metadata: Metadata = { title: "Moments" }
export const dynamic = "force-dynamic"

export default async function MomentsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams
  const supabase = await createClient()
  const [{ data: auth }, { data }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("moments").select("*").order("moment_date", { ascending: false }).order("created_at", { ascending: false }),
  ])
  const moments = await withPhotoUrls(supabase, (data ?? []) as Moment[])

  return (
    <Stagger className="mx-auto max-w-5xl">
      <Item>
        <p className="label">{moments.length} kept</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">Moments</h1>
        <p className="mt-2 text-sm text-ink-soft">A photo and a line. The easiest way to save a day before it slips by.</p>
      </Item>

      <Item className="mt-8 max-w-3xl">
        <Composer userId={auth?.claims?.sub ?? ""} today={isoDay()} />
      </Item>

      <Item className="mt-10">
        <Gallery moments={moments} openId={m} />
      </Item>
    </Stagger>
  )
}
