// Little cartoon scenes for moments without photos.
// A scene is just data (emoji + a palette), so it costs nothing to store or render.

export const PALETTES = {
  dawn: { light: ["#fde4d3", "#f7c9d4"], dark: ["#3b2a2c", "#2b2233"] },
  day: { light: ["#dff0fb", "#fdf3d9"], dark: ["#1f2d38", "#2d2a20"] },
  dusk: { light: ["#fbd5c0", "#d9c6ec"], dark: ["#3a2626", "#28223a"] },
  night: { light: ["#cfd6f2", "#e6dcf5"], dark: ["#161b33", "#231a33"] },
  rain: { light: ["#dbe4ec", "#e9eef2"], dark: ["#1d252c", "#22282e"] },
  spring: { light: ["#fbe3ea", "#e5f3df"], dark: ["#33232a", "#1f2b22"] },
  summer: { light: ["#d6f1ec", "#fdf0c9"], dark: ["#1a2e2b", "#2f2a1a"] },
  autumn: { light: ["#f8dcc2", "#f1e4c9"], dark: ["#35261b", "#2e2719"] },
  snow: { light: ["#eef3f8", "#e3eaf3"], dark: ["#1f242b", "#242a33"] },
  cozy: { light: ["#f3e2cf", "#f7ece0"], dark: ["#2e241c", "#2a221d"] },
  sea: { light: ["#cfe8f3", "#e0f4ee"], dark: ["#162a33", "#18302b"] },
  grace: { light: ["#f6ead3", "#f4e4ea"], dark: ["#302a1c", "#30242a"] },
} as const

export type Palette = keyof typeof PALETTES
export const PALETTE_NAMES = Object.keys(PALETTES) as Palette[]

export interface MomentArt {
  main: string // the subject, drawn large
  companions: string[] // 0–2 smaller things in the scene
  ambient: string // a tiny decoration scattered in the background
  palette: Palette
  by?: "ai" | "local"
}

const EMOJI = /^\p{Extended_Pictographic}/u

/** Keep only well-formed scenes (anything from the AI or the database passes through here). */
export function cleanArt(raw: unknown): MomentArt | null {
  if (!raw || typeof raw !== "object") return null
  const a = raw as Record<string, unknown>
  const isEmoji = (v: unknown): v is string => typeof v === "string" && v.length <= 16 && EMOJI.test(v)
  if (!isEmoji(a.main)) return null
  return {
    main: a.main,
    companions: (Array.isArray(a.companions) ? a.companions : []).filter(isEmoji).slice(0, 2),
    ambient: isEmoji(a.ambient) ? a.ambient : "✨",
    palette: PALETTE_NAMES.includes(a.palette as Palette) ? (a.palette as Palette) : "cozy",
    by: a.by === "ai" ? "ai" : "local",
  }
}

/* ── The private, built-in picker: keywords in English and Korean ─────────── */

type Rule = { words: string[]; emoji: string; palette?: Palette; ambient?: string }

const RULES: Rule[] = [
  { words: ["pray", "prayer", "기도"], emoji: "🙏", palette: "grace", ambient: "✨" },
  { words: ["church", "worship", "service", "교회", "예배", "찬양"], emoji: "⛪", palette: "grace", ambient: "🕊️" },
  { words: ["bible", "verse", "devotion", "말씀", "성경", "큐티"], emoji: "📖", palette: "grace", ambient: "✨" },
  { words: ["graduate", "graduation", "졸업"], emoji: "🎓", palette: "spring", ambient: "🎉" },
  { words: ["birthday", "생일", "생신"], emoji: "🎂", palette: "spring", ambient: "🎈" },
  { words: ["coffee", "cafe", "café", "latte", "커피", "카페"], emoji: "☕", palette: "cozy", ambient: "🤎" },
  { words: ["tea", "차 한"], emoji: "🍵", palette: "cozy", ambient: "🌿" },
  { words: ["dinner", "lunch", "breakfast", "brunch", "food", "meal", "ate", "밥", "저녁", "점심", "먹었"], emoji: "🍜", palette: "cozy", ambient: "✨" },
  { words: ["pizza", "피자"], emoji: "🍕", palette: "cozy" },
  { words: ["korean bbq", "kbbq", "고기", "삼겹"], emoji: "🥩", palette: "cozy", ambient: "🔥" },
  { words: ["dessert", "cake", "ice cream", "디저트", "케이크", "아이스크림"], emoji: "🍰", palette: "spring" },
  { words: ["friend", "hung out", "hang out", "친구", "동기", "형", "누나", "언니", "오빠"], emoji: "🧑‍🤝‍🧑", ambient: "💛" },
  { words: ["family", "mom", "dad", "parents", "가족", "엄마", "아빠", "부모"], emoji: "🏡", palette: "cozy", ambient: "💗" },
  { words: ["love", "date", "사랑", "데이트", "설레"], emoji: "💗", palette: "spring", ambient: "🌸" },
  { words: ["study", "exam", "class", "lecture", "homework", "library", "공부", "시험", "수업", "과제", "도서관"], emoji: "📚", palette: "day", ambient: "✏️" },
  { words: ["code", "coding", "project", "hackathon", "코딩", "개발", "프로젝트"], emoji: "💻", palette: "night", ambient: "✨" },
  { words: ["interview", "job", "offer", "intern", "면접", "취업", "인턴"], emoji: "💼", palette: "day", ambient: "🍀" },
  { words: ["game", "league", "ranked", "게임", "롤 "], emoji: "🎮", palette: "night", ambient: "⭐" },
  { words: ["music", "song", "concert", "음악", "노래", "콘서트"], emoji: "🎵", palette: "dusk", ambient: "🎶" },
  { words: ["movie", "film", "영화"], emoji: "🎬", palette: "night", ambient: "🍿" },
  { words: ["walk", "stroll", "산책", "걸었"], emoji: "🚶", palette: "day", ambient: "🍃" },
  { words: ["run", "gym", "workout", "exercise", "운동", "헬스", "달리"], emoji: "🏃", palette: "day", ambient: "💪" },
  { words: ["basketball", "농구"], emoji: "🏀", palette: "day" },
  { words: ["soccer", "football", "축구"], emoji: "⚽", palette: "day" },
  { words: ["drive", "car", "road trip", "드라이브", "운전"], emoji: "🚗", palette: "day", ambient: "🌤️" },
  { words: ["flight", "travel", "trip", "airport", "여행", "비행기", "공항"], emoji: "✈️", palette: "day", ambient: "☁️" },
  { words: ["beach", "ocean", "sea", "lake", "바다", "해변", "호수"], emoji: "🌊", palette: "sea", ambient: "🐚" },
  { words: ["sunset", "노을", "해질"], emoji: "🌇", palette: "dusk", ambient: "✨" },
  { words: ["sunrise", "morning", "아침", "새벽", "해돋"], emoji: "🌅", palette: "dawn", ambient: "☁️" },
  { words: ["night", "stars", "moon", "밤", "별빛", "달빛"], emoji: "🌙", palette: "night", ambient: "⭐" },
  { words: ["rain", "rainy", "비가", "비 오", "장마"], emoji: "🌧️", palette: "rain", ambient: "💧" },
  { words: ["snow", "snowy", "눈이", "눈 오", "첫눈"], emoji: "☃️", palette: "snow", ambient: "❄️" },
  { words: ["flower", "blossom", "spring", "꽃", "벚꽃", "봄"], emoji: "🌸", palette: "spring", ambient: "🌸" },
  { words: ["autumn", "fall leaves", "가을", "단풍"], emoji: "🍁", palette: "autumn", ambient: "🍂" },
  { words: ["cat", "kitty", "고양이"], emoji: "🐱", palette: "cozy", ambient: "🐾" },
  { words: ["dog", "puppy", "강아지"], emoji: "🐶", palette: "day", ambient: "🐾" },
  { words: ["laugh", "funny", "lol", "웃었", "ㅋㅋ"], emoji: "😆", ambient: "✨" },
  { words: ["cry", "cried", "sad", "울었", "슬프", "눈물"], emoji: "🥹", palette: "rain", ambient: "💧" },
  { words: ["tired", "sleep", "nap", "피곤", "잠을", "졸려"], emoji: "😴", palette: "night", ambient: "💤" },
  { words: ["grateful", "thankful", "thanks", "감사"], emoji: "🌻", palette: "grace", ambient: "✨" },
  { words: ["home", "room", "dorm", "집에", "기숙사"], emoji: "🛋️", palette: "cozy", ambient: "🕯️" },
  { words: ["gift", "present", "선물"], emoji: "🎁", palette: "spring", ambient: "🎀" },
  { words: ["photo", "picture", "사진"], emoji: "📸", ambient: "✨" },
]

const SEASON: Palette[] = ["snow", "snow", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "snow"]
const DEFAULTS = ["✨", "🌿", "🫶", "🌼", "☁️"]

/** English: whole words (plus plurals/tenses). Korean: substrings, since particles attach to words. */
const matches = (text: string, word: string) =>
  /^[a-z0-9 ]+$/i.test(word) ? new RegExp("\\b" + word + "(s|es|ed|d|ing)?\\b", "i").test(text) : text.includes(word)

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7)

/**
 * Picks a scene from what you wrote, entirely on your own server (no AI, nothing sent anywhere).
 * `seed` lets "redraw" give a different arrangement.
 */
export function localArt(caption: string | null, day: string, seed = 0): MomentArt {
  const text = (caption ?? "").toLowerCase()
  const hits = RULES.filter((r) => r.words.some((w) => matches(text, w)))
  const h = hash(`${text}|${seed}`)
  const month = Number(day.slice(5, 7)) - 1

  if (hits.length === 0) {
    return { main: DEFAULTS[h % DEFAULTS.length], companions: [], ambient: "✨", palette: seed ? PALETTE_NAMES[h % PALETTE_NAMES.length] : SEASON[month] ?? "cozy", by: "local" }
  }
  const start = seed % hits.length
  const ordered = [...hits.slice(start), ...hits.slice(0, start)]
  const first = ordered[0]
  return {
    main: first.emoji,
    companions: ordered.slice(1, 3).map((r) => r.emoji),
    ambient: first.ambient ?? ordered.find((r) => r.ambient)?.ambient ?? "✨",
    palette: first.palette ?? ordered.find((r) => r.palette)?.palette ?? SEASON[month] ?? "cozy",
    by: "local",
  }
}
