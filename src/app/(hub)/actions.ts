"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { isoDay, promptFor } from "@/lib/dates"
import type { ThoughtStatus } from "@/lib/types"

/* ── Session ─────────────────────────────────────────────────────────────── */

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

/* ── Chapters ────────────────────────────────────────────────────────────── */

export async function createChapter(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim()
  const startsOn = String(formData.get("starts_on") ?? "") || isoDay()
  if (!title) return
  const supabase = await createClient()
  await supabase.from("chapters").insert({ title, starts_on: startsOn })
  revalidatePath("/", "layout")
}

async function currentChapterId() {
  const supabase = await createClient()
  const { data } = await supabase.from("chapters").select("id").is("ends_on", null).order("starts_on", { ascending: false }).limit(1)
  return data?.[0]?.id ?? null
}

/* ── Thoughts ────────────────────────────────────────────────────────────── */

export async function addThought(body: string) {
  const text = body.trim()
  if (!text) return { ok: false as const }
  const supabase = await createClient()
  const { error } = await supabase.from("thoughts").insert({ body: text })
  revalidatePath("/")
  revalidatePath("/thoughts")
  return { ok: !error }
}

export async function setThoughtStatus(id: string, status: ThoughtStatus) {
  const supabase = await createClient()
  await supabase.from("thoughts").update({ status }).eq("id", id)
  revalidatePath("/")
  revalidatePath("/thoughts")
}

export async function deleteThought(id: string) {
  const supabase = await createClient()
  await supabase.from("thoughts").delete().eq("id", id)
  revalidatePath("/")
  revalidatePath("/thoughts")
}

/* ── Journal ─────────────────────────────────────────────────────────────── */

/** Open today's entry, creating it (with today's prompt) if it doesn't exist yet. */
export async function openToday() {
  const supabase = await createClient()
  const today = isoDay()
  const { data: existing } = await supabase.from("entries").select("id").eq("entry_date", today).order("created_at").limit(1)
  if (existing?.[0]) redirect(`/journal/${existing[0].id}`)

  const { data, error } = await supabase
    .from("entries")
    .insert({ entry_date: today, prompt: promptFor(today), chapter_id: await currentChapterId() })
    .select("id")
    .single()
  if (error || !data) throw new Error("Could not create today's entry")
  redirect(`/journal/${data.id}`)
}

/** A fresh entry (for a second entry today, or a past day). */
export async function newEntry(formData?: FormData) {
  const day = String(formData?.get("entry_date") ?? "") || isoDay()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("entries")
    .insert({ entry_date: day, chapter_id: await currentChapterId() })
    .select("id")
    .single()
  if (error || !data) throw new Error("Could not create entry")
  redirect(`/journal/${data.id}`)
}

export async function saveEntry(id: string, patch: { title?: string | null; body?: string; mood?: number | null; entry_date?: string }) {
  const supabase = await createClient()
  const { data, error } = await supabase.from("entries").update(patch).eq("id", id).select("updated_at").single()
  revalidatePath("/journal")
  revalidatePath("/")
  return error ? { ok: false as const } : { ok: true as const, updatedAt: data.updated_at as string }
}

export async function deleteEntry(id: string) {
  const supabase = await createClient()
  await supabase.from("entries").delete().eq("id", id)
  revalidatePath("/journal")
  revalidatePath("/")
  redirect("/journal")
}
