import "server-only"

import Anthropic from "@anthropic-ai/sdk"

/**
 * Optional, on request only: Claude checks a journal page for Korean spacing (띄어쓰기)
 * and clear spelling mistakes in Korean or English. It returns small edits for you to
 * review; nothing is changed until you apply them. Needs ANTHROPIC_API_KEY.
 */
export const proofreadEnabled = Boolean(process.env.ANTHROPIC_API_KEY)
const MODEL = process.env.INAE_PROOFREAD_MODEL || process.env.INAE_ART_MODEL || "claude-opus-5-5"
export const PROOFREAD_LIMIT = 12_000 // characters

export type Fix = { original: string; fixed: string; kind: "spacing" | "spelling" }

const SCHEMA = {
  type: "object",
  properties: {
    edits: {
      type: "array",
      items: {
        type: "object",
        properties: {
          original: { type: "string", description: "An exact, verbatim substring of the text: the mistake plus just enough neighbouring characters to be unique." },
          fixed: { type: "string", description: "The same span, corrected." },
          kind: { type: "string", enum: ["spacing", "spelling"] },
        },
        required: ["original", "fixed", "kind"],
        additionalProperties: false,
      },
    },
  },
  required: ["edits"],
  additionalProperties: false,
} as const

const SYSTEM = `You proofread a private journal written in Korean, English, or both.
Fix only:
1. Korean word spacing (띄어쓰기) following standard 한글 맞춤법 rules: 의존 명사 (할 수 있다, 먹을 것), 보조 용언, 조사 attached to nouns, units, etc.
2. Clear spelling mistakes and typos in Korean (맞춤법, e.g. 되/돼, 안/않, 웬/왠) or English.
Never change wording, tone, slang, casual speech, sentence endings, grammar style, punctuation choices, line breaks, or anything that is a matter of taste. If unsure, leave it.
Each edit's "original" must be copied character-for-character from the text (including its spaces), kept short: the faulty word or words plus a little context only if needed to be unique. Return an empty list if nothing needs fixing.`

let client: Anthropic | null = null

export async function proofread(text: string): Promise<{ ok: true; fixes: Fix[] } | { ok: false; error: string }> {
  if (!proofreadEnabled) return { ok: false, error: "Add ANTHROPIC_API_KEY to turn on spacing fixes." }
  if (!text.trim()) return { ok: true, fixes: [] }
  if (text.length > PROOFREAD_LIMIT) return { ok: false, error: "This page is too long to check at once." }
  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 })

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `<text>\n${text}\n</text>` }],
    })
    if (response.stop_reason === "refusal") return { ok: false, error: "Couldn't check this page." }
    const block = response.content.find((b) => b.type === "text")
    if (!block || block.type !== "text") return { ok: false, error: "Couldn't check this page." }
    const { edits } = JSON.parse(block.text) as { edits: Fix[] }
    // Keep only real changes that actually point into the text.
    const fixes = edits.filter((e) => e.original && e.original !== e.fixed && text.includes(e.original))
    return { ok: true, fixes }
  } catch (error) {
    console.warn("[inae] proofread failed", error instanceof Anthropic.APIError ? error.status : error)
    return { ok: false, error: "Couldn't reach the checker. Try again in a moment." }
  }
}
