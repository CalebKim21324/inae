import { notFound } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Entry } from "@/lib/types"
import Editor from "./editor"

export const dynamic = "force-dynamic"

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from("entries").select("*").eq("id", id).maybeSingle()
  if (!data) notFound()
  return <Editor entry={data as Entry} />
}
