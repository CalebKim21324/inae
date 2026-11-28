// Row shapes for the tables in supabase/migrations/0001_init.sql.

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
