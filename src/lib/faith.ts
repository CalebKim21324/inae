import { daysBetween } from "@/lib/dates"

export const DEFAULT_VERSE = {
  id: "default",
  reference: "Hosea 6:6 · ESV",
  text: "For I desire steadfast love and not sacrifice, the knowledge of God rather than burnt offerings.",
}

/** One saved verse per day, rotating through all of them; Hosea 6:6 until you save your own. */
export function verseOfDay<T extends { id: string; reference: string; text: string | null }>(verses: T[], today: string) {
  const withText = verses.filter((v) => v.text?.trim())
  if (withText.length === 0) return DEFAULT_VERSE
  const v = withText[daysBetween("2026-01-01", today) % withText.length]
  return { id: v.id, reference: v.reference, text: v.text! }
}
