"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { isoDay, promptFor, shiftDay } from "@/lib/dates"
import { drawArt } from "@/lib/art-ai"
import { proofread } from "@/lib/proofread"
import type { GoalHorizon, GoalStatus, ThoughtStatus } from "@/lib/types"

/* ── Session ─────────────────────────────────────────────────────────────── */

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

/* ── Proofreading ───────────────────────────────────────────────────────── */

/** Korean spacing + spelling suggestions for a journal page (only when you ask). */
export async function checkSpacing(text: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return { ok: false as const, error: "Sign in again to use this." }
  return proofread(String(text ?? ""))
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

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** Begin a new season: closes the one you're in (the day before) and opens the next. */
export async function beginChapter(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim()
  const subtitle = String(formData.get("subtitle") ?? "").trim() || null
  const startsOn = String(formData.get("starts_on") ?? "")
  if (!title || !DAY.test(startsOn)) return { ok: false as const }
  const supabase = await createClient()
  await supabase.from("chapters").update({ ends_on: shiftDay(startsOn, { days: -1 }) }).is("ends_on", null).lt("starts_on", startsOn)
  const { error } = await supabase.from("chapters").insert({ title, subtitle, starts_on: startsOn })
  revalidatePath("/", "layout")
  return { ok: !error }
}

export async function updateChapter(
  id: string,
  patch: { title: string; subtitle: string | null; starts_on: string; ends_on: string | null },
) {
  const title = patch.title.trim()
  if (!title || !DAY.test(patch.starts_on) || (patch.ends_on && !DAY.test(patch.ends_on))) return { ok: false as const }
  const supabase = await createClient()
  const { error } = await supabase
    .from("chapters")
    .update({ title, subtitle: patch.subtitle?.trim() || null, starts_on: patch.starts_on, ends_on: patch.ends_on || null })
    .eq("id", id)
  revalidatePath("/", "layout")
  return { ok: !error }
}

export async function deleteChapter(id: string) {
  const supabase = await createClient()
  await supabase.from("chapters").delete().eq("id", id)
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
  const [{ data: existing }, chapterId] = await Promise.all([
    supabase.from("entries").select("id").eq("entry_date", today).order("created_at").limit(1),
    currentChapterId(),
  ])
  if (existing?.[0]) redirect(`/journal/${existing[0].id}`)

  const { data, error } = await supabase
    .from("entries")
    .insert({ entry_date: today, prompt: promptFor(today), chapter_id: chapterId })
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

/* ── Moments ─────────────────────────────────────────────────────────────── */

/** Photos are uploaded straight to private storage by the browser; this saves the row. */
export async function addMoment(input: { caption: string; moment_date: string; photo_paths: string[] }) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims?.sub
  if (!userId) return { ok: false as const }
  const caption = input.caption.trim() || null
  const paths = input.photo_paths.filter((p) => p.startsWith(`${userId}/`)).slice(0, 12)
  if (!caption && paths.length === 0) return { ok: false as const }
  const day = DAY.test(input.moment_date) ? input.moment_date : isoDay()
  const row: Record<string, unknown> = { caption, moment_date: day, photo_paths: paths, chapter_id: await currentChapterId() }
  // No photos: draw a little scene from the caption (Claude if configured, else the built-in picker).
  const art = paths.length ? null : await drawArt(caption, day)
  let { error } = await supabase.from("moments").insert(art ? { ...row, art } : row)
  if (error && art) ({ error } = await supabase.from("moments").insert(row)) // art column not added yet: scene is picked on the fly instead
  revalidatePath("/moments")
  revalidatePath("/timeline")
  revalidatePath("/")
  return { ok: !error }
}

export async function updateMomentCaption(id: string, caption: string) {
  const supabase = await createClient()
  await supabase.from("moments").update({ caption: caption.trim() || null }).eq("id", id)
  revalidatePath("/moments")
  revalidatePath("/timeline")
  revalidatePath("/")
}

export async function deleteMoment(id: string) {
  const supabase = await createClient()
  const { data } = await supabase.from("moments").select("photo_paths").eq("id", id).maybeSingle()
  if (data?.photo_paths?.length) await supabase.storage.from("moments").remove(data.photo_paths)
  await supabase.from("moments").delete().eq("id", id)
  revalidatePath("/moments")
  revalidatePath("/timeline")
  revalidatePath("/")
}

/** "Draw it again": a fresh scene for a moment without photos. */
export async function redrawMoment(id: string, attempt: number) {
  const supabase = await createClient()
  const { data } = await supabase.from("moments").select("caption, moment_date").eq("id", id).maybeSingle()
  if (!data) return { ok: false as const }
  const art = await drawArt(data.caption, data.moment_date, Math.max(1, attempt))
  const { error } = await supabase.from("moments").update({ art }).eq("id", id)
  revalidatePath("/moments")
  revalidatePath("/timeline")
  revalidatePath("/")
  return { ok: true as const, art, saved: !error }
}

/* ── Values & Goals ──────────────────────────────────────────────────────── */

const touchValues = () => {
  revalidatePath("/values")
  revalidatePath("/")
}

export async function addValue(name: string, why: string) {
  const n = name.trim()
  if (!n) return { ok: false as const }
  const supabase = await createClient()
  const { data: last } = await supabase.from("core_values").select("position").order("position", { ascending: false }).limit(1)
  const { data, error } = await supabase
    .from("core_values")
    .insert({ name: n, why: why.trim() || null, position: (last?.[0]?.position ?? -1) + 1 })
    .select("*")
    .single()
  touchValues()
  return error ? { ok: false as const } : { ok: true as const, value: data }
}

export async function updateValue(id: string, name: string, why: string) {
  if (!name.trim()) return
  const supabase = await createClient()
  await supabase.from("core_values").update({ name: name.trim(), why: why.trim() || null }).eq("id", id)
  touchValues()
}

export async function deleteValue(id: string) {
  const supabase = await createClient()
  await supabase.from("core_values").delete().eq("id", id)
  touchValues()
}

/** Save a new order after dragging (ids from first to last). */
export async function reorderValues(ids: string[]) {
  const supabase = await createClient()
  await Promise.all(ids.map((id, position) => supabase.from("core_values").update({ position }).eq("id", id)))
  touchValues()
}

const HORIZONS: GoalHorizon[] = ["life", "week", "month", "season", "year"]

type GoalDetails = { note?: string | null; next_step?: string | null; due_on?: string | null }

/** Optional details, trimmed; only the ones given are sent (so short intentions work before 0003 is run). */
const goalDetails = (d: GoalDetails) => {
  const out: Record<string, string | null> = {}
  for (const k of ["note", "next_step", "due_on"] as const) if (d[k] !== undefined) out[k] = d[k]?.trim() || null
  if (out.due_on && !DAY.test(out.due_on)) out.due_on = null
  return out
}

export async function addGoal(input: { title: string; horizon: GoalHorizon; value_id: string | null } & GoalDetails) {
  const title = input.title.trim()
  if (!title || !HORIZONS.includes(input.horizon)) return { ok: false as const }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("goals")
    .insert({ title, horizon: input.horizon, value_id: input.value_id || null, ...goalDetails(input) })
    .select("*")
    .single()
  touchValues()
  return error ? { ok: false as const } : { ok: true as const, goal: data }
}

export async function updateGoal(id: string, input: { title: string; value_id: string | null } & GoalDetails) {
  const title = input.title.trim()
  if (!title) return { ok: false as const }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("goals")
    .update({ title, value_id: input.value_id || null, ...goalDetails(input) })
    .eq("id", id)
    .select("*")
    .single()
  touchValues()
  return error ? { ok: false as const } : { ok: true as const, goal: data }
}

export async function setGoalStatus(id: string, status: GoalStatus) {
  const supabase = await createClient()
  await supabase.from("goals").update({ status }).eq("id", id)
  touchValues()
}

export async function deleteGoal(id: string) {
  const supabase = await createClient()
  await supabase.from("goals").delete().eq("id", id)
  touchValues()
}

/* ── Faith ───────────────────────────────────────────────────────────────── */

const touchFaith = () => {
  revalidatePath("/faith")
  revalidatePath("/")
}

export async function addVerse(input: { reference: string; text: string; note: string }) {
  let reference = input.reference.trim()
  if (!reference) return { ok: false as const }
  // NIV unless you say otherwise (or it's a Korean reference like 시편 23:1)
  if (!/·|(NIV|ESV|KJV|NKJV|NLT|NASB|CSB|MSG|WEB|RSV|NRSV|AMP)/i.test(reference) && !/[가-힣]/.test(reference)) reference += " · NIV"
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("verses")
    .insert({ reference, text: input.text.trim() || null, note: input.note.trim() || null, saved_on: isoDay() })
    .select("*")
    .single()
  touchFaith()
  return error ? { ok: false as const } : { ok: true as const, verse: data }
}

export async function deleteVerse(id: string) {
  const supabase = await createClient()
  await supabase.from("verses").delete().eq("id", id)
  touchFaith()
}

export async function addPrayer(body: string) {
  const text = body.trim()
  if (!text) return { ok: false as const }
  const supabase = await createClient()
  const { data, error } = await supabase.from("prayers").insert({ body: text, prayed_on: isoDay() }).select("*").single()
  touchFaith()
  return error ? { ok: false as const } : { ok: true as const, prayer: data }
}

/** Mark a prayer answered (with an optional note on how), or pass null to hold it open again. */
export async function answerPrayer(id: string, note: string | null) {
  const supabase = await createClient()
  await supabase
    .from("prayers")
    .update(note === null ? { answered_on: null, answer_note: null } : { answered_on: isoDay(), answer_note: note.trim() || null })
    .eq("id", id)
  touchFaith()
}

export async function deletePrayer(id: string) {
  const supabase = await createClient()
  await supabase.from("prayers").delete().eq("id", id)
  touchFaith()
}

export async function logReading(passage: string, note = "") {
  const text = passage.trim()
  if (!text) return { ok: false as const }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("readings")
    .insert({ passage: text, note: note.trim() || null, read_on: isoDay() })
    .select("*")
    .single()
  touchFaith()
  return error ? { ok: false as const } : { ok: true as const, reading: data }
}

export async function deleteReading(id: string) {
  const supabase = await createClient()
  await supabase.from("readings").delete().eq("id", id)
  touchFaith()
}

/* ── Evening ─────────────────────────────────────────────────────────────── */

/**
 * The evening reflection: a few lines appended to today's page (created if needed),
 * so the day's keepsakes live with the journal, not in a separate place.
 */
export async function saveReflection(input: { keep: string; letGo: string; thanks: string }) {
  const lines = [
    input.keep.trim() && `Worth keeping: ${input.keep.trim()}`,
    input.letGo.trim() && `Letting go: ${input.letGo.trim()}`,
    input.thanks.trim() && `Thankful for: ${input.thanks.trim()}`,
  ].filter(Boolean) as string[]
  if (lines.length === 0) return { ok: false as const }

  const supabase = await createClient()
  const today = isoDay()
  const [{ data: existing }, chapterId] = await Promise.all([
    supabase.from("entries").select("id, body").eq("entry_date", today).order("created_at").limit(1),
    currentChapterId(),
  ])
  const block = `Evening\n${lines.join("\n")}`
  const entry = existing?.[0]
  const { data, error } = entry
    ? await supabase
        .from("entries")
        .update({ body: entry.body.trim() ? `${entry.body.trimEnd()}\n\n${block}` : block })
        .eq("id", entry.id)
        .select("id")
        .single()
    : await supabase
        .from("entries")
        .insert({ entry_date: today, body: block, prompt: promptFor(today), chapter_id: chapterId })
        .select("id")
        .single()
  revalidatePath("/")
  revalidatePath("/journal")
  return error || !data ? { ok: false as const } : { ok: true as const, id: data.id as string }
}
