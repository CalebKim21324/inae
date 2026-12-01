// Row shapes for the tables in supabase/migrations/.

import type { MomentArt } from "@/lib/art"

export interface Chapter {
  id: string
  title: string
  subtitle: string | null
  starts_on: string
  ends_on: string | null
  created_at: string
}

export interface Entry {
  id: string
  chapter_id: string | null
  entry_date: string
  title: string | null
  body: string
  mood: number | null
  prompt: string | null
  created_at: string
  updated_at: string
}

export type ThoughtStatus = "inbox" | "kept" | "archived"

export interface Thought {
  id: string
  body: string
  status: ThoughtStatus
  created_at: string
}

export interface Verse {
  id: string
  reference: string
  text: string | null
  note: string | null
  saved_on: string
}

/** Mood scale used by the journal (1–5), gentle words rather than scores. */
export const MOODS = ["Heavy", "Low", "Okay", "Good", "Full"] as const

/** A soft color for each mood, used as a small dot. */
export const MOOD_COLORS = ["#7d8aa6", "#a395b0", "#c4a77d", "#7fa58a", "#d17d8f"] as const

export interface Moment {
  id: string
  chapter_id: string | null
  moment_date: string
  caption: string | null
  photo_paths: string[]
  art?: unknown // MomentArt JSON (0002_moment_art.sql); may be absent
  created_at: string
}

/** A moment with short-lived signed URLs for its private photos. */
export interface MomentView {
  id: string
  moment_date: string
  caption: string | null
  photos: { path: string; url: string }[]
  /** A drawn scene when there are no photos (saved, or picked on the fly). */
  art: MomentArt | null
}

export interface CoreValue {
  id: string
  name: string
  why: string | null
  position: number
  created_at: string
}

export type GoalHorizon = "life" | "week" | "month" | "season" | "year"
export type GoalStatus = "open" | "done" | "let_go"

export interface Goal {
  id: string
  value_id: string | null
  title: string
  horizon: GoalHorizon
  status: GoalStatus
  note: string | null // why it matters
  next_step?: string | null // 0003_life_goals.sql
  due_on: string | null // target date (long-term goals)
  created_at: string
}

export interface Prayer {
  id: string
  body: string
  prayed_on: string
  answered_on: string | null
  answer_note: string | null
  created_at: string
}

export interface Reading {
  id: string
  passage: string
  read_on: string
  note: string | null
  created_at: string
}
