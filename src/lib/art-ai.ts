import "server-only"

import Anthropic from "@anthropic-ai/sdk"

import { cleanArt, localArt, PALETTE_NAMES, type MomentArt } from "@/lib/art"

/**
 * Optional: let Claude compose the little scene for a moment without photos.
 * Only the caption (one line) is sent, and only when ANTHROPIC_API_KEY is set.
 * Without a key, or if anything goes wrong, the private built-in picker is used.
 */
export const aiArtEnabled = Boolean(process.env.ANTHROPIC_API_KEY)
const MODEL = process.env.INAE_ART_MODEL || "claude-opus-5-5"

const SCHEMA = {
  type: "object",
  properties: {
    main: { type: "string", description: "One emoji: the heart of the moment, drawn large." },
    companions: { type: "array", items: { type: "string" }, description: "0 to 2 emoji that complete the scene." },
    ambient: { type: "string", description: "One small decorative emoji scattered in the background (sparkles, petals, raindrops, stars...)." },
    palette: { type: "string", enum: PALETTE_NAMES, description: "The background mood." },
  },
  required: ["main", "companions", "ambient", "palette"],
  additionalProperties: false,
} as const

const SYSTEM = `You illustrate entries in a private memory journal as tiny cartoon scenes made of emoji.
Given one line someone wrote about a moment in their life (English, Korean, or both), choose emoji that a friend would draw to capture it: concrete, warm, specific to what happened. Prefer objects, places, weather and activities over generic faces or hearts. Each emoji must be a single standard emoji.
Palettes: dawn, day, dusk, night, rain, spring, summer, autumn, snow, cozy (indoors, warm), sea, grace (faith, gratitude, church).`

let client: Anthropic | null = null

export async function drawArt(caption: string | null, day: string, attempt = 0): Promise<MomentArt> {
  const fallback = localArt(caption, day, attempt)
  if (!aiArtEnabled || !caption?.trim()) return fallback
  client ??= new Anthropic({ timeout: 20_000, maxRetries: 1 })

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Date: ${day}\nMoment: ${caption.trim().slice(0, 500)}${attempt ? `\n(Draw it differently from before, variation ${attempt}.)` : ""}`,
        },
      ],
    })
    if (response.stop_reason === "refusal") return fallback
    const text = response.content.find((b) => b.type === "text")
    if (!text || text.type !== "text") return fallback
    const art = cleanArt(JSON.parse(text.text))
    return art ? { ...art, by: "ai" } : fallback
  } catch (error) {
    if (error instanceof Anthropic.APIError) console.warn(`[inae] art: Claude API ${error.status}, using built-in picker`)
    else console.warn("[inae] art: using built-in picker", error)
    return fallback
  }
}
