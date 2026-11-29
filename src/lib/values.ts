/** Each value gets a soft tint (by its position) that its intentions carry too. */
export const VALUE_TINTS = ["#d17d8f", "#7fa58a", "#c4a77d", "#a395b0", "#7d9bb8", "#c98f6b"] as const

export const tintAt = (index: number) => VALUE_TINTS[((index % VALUE_TINTS.length) + VALUE_TINTS.length) % VALUE_TINTS.length]
