import "server-only"

import { daysBetween } from "@/lib/dates"

export type Word = { id: string; reference: string; text: string; link?: string }

/** Short NIV verses for days when the verse of the day runs long. One per day, in turn. */
const SHORT: [string, string][] = [
  ["Psalm 90:12", "Teach us to number our days, that we may gain a heart of wisdom."],
  ["Philippians 4:13", "I can do all this through him who gives me strength."],
  ["Proverbs 3:5–6", "Trust in the LORD with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight."],
  ["Psalm 23:1", "The LORD is my shepherd, I lack nothing."],
  ["Matthew 6:33", "But seek first his kingdom and his righteousness, and all these things will be given to you as well."],
  ["2 Corinthians 5:7", "For we live by faith, not by sight."],
  ["Psalm 118:24", "The LORD has done it this very day; let us rejoice today and be glad."],
  ["1 Corinthians 16:14", "Do everything in love."],
  ["Psalm 119:105", "Your word is a lamp for my feet, a light on my path."],
  ["Hebrews 11:1", "Now faith is confidence in what we hope for and assurance about what we do not see."],
  ["Matthew 11:28", "Come to me, all you who are weary and burdened, and I will give you rest."],
  ["Psalm 37:4", "Take delight in the LORD, and he will give you the desires of your heart."],
  ["Romans 12:12", "Be joyful in hope, patient in affliction, faithful in prayer."],
  ["Psalm 46:1", "God is our refuge and strength, an ever-present help in trouble."],
  ["Hosea 6:6", "For I desire mercy, not sacrifice, and acknowledgment of God rather than burnt offerings."],
  ["1 John 4:19", "We love because he first loved us."],
  ["Proverbs 16:3", "Commit to the LORD whatever you do, and he will establish your plans."],
  ["Ecclesiastes 3:1", "There is a time for everything, and a season for every activity under the heavens."],
  ["Galatians 6:9", "Let us not become weary in doing good, for at the proper time we will reap a harvest if we do not give up."],
  ["Isaiah 26:3", "You will keep in perfect peace those whose minds are steadfast, because they trust in you."],
  ["Lamentations 3:22–23", "Because of the LORD's great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness."],
  ["Romans 8:28", "And we know that in all things God works for the good of those who love him, who have been called according to his purpose."],
  ["Philippians 4:6", "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God."],
  ["Psalm 16:11", "You make known to me the path of life; you will fill me with joy in your presence, with eternal pleasures at your right hand."],
  ["1 Thessalonians 5:16–18", "Rejoice always, pray continually, give thanks in all circumstances; for this is God's will for you in Christ Jesus."],
  ["Joshua 1:9", "Have I not commanded you? Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go."],
]
const SHORT_ENOUGH = 170 // characters

const shortFor = (today: string): Word => {
  const [reference, text] = SHORT[daysBetween("2026-01-01", today) % SHORT.length]
  return { id: `short-${reference}`, reference: `${reference} · NIV`, text }
}

const decode = (s: string) =>
  s
    .replace(/&ldquo;|&rdquo;|&#8220;|&#8221;/g, '"')
    .replace(/&lsquo;|&rsquo;|&#8216;|&#8217;/g, "'")
    .replace(/&mdash;|&#8212;/g, "—")
    .replace(/&ndash;|&#8211;/g, "–")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim()

/**
 * The word of the day: Bible Gateway's NIV verse of the day when it's short enough to hold
 * in one breath; otherwise (or offline) a short NIV verse from the list above.
 * Cached for an hour.
 */
export async function wordOfDay(saved: { id: string; reference: string; text: string | null }[], today: string): Promise<Word> {
  try {
    const res = await fetch("https://www.biblegateway.com/votd/get/?format=json&version=NIV", { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) })
    if (res.ok) {
      const { votd } = (await res.json()) as { votd?: { rawtext?: string; content?: string; display_ref?: string; permalink?: string } }
      const text = decode(votd?.rawtext || votd?.content || "")
      if (text && text.length <= SHORT_ENOUGH && votd?.display_ref) return { id: "votd", reference: `${votd.display_ref} · NIV`, text, link: votd.permalink ? decode(votd.permalink) : undefined }
    }
  } catch {
    // offline or slow: use the list
  }
  return shortFor(today)
}
