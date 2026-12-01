import "server-only"

import { localArt } from "@/lib/art"
import { dayLine, daysBetween, greeting, isoDay, longDate, phaseNow, promptFor, shiftDay, shortDate, zonedStart } from "@/lib/dates"
import type { Home, RiverItem } from "@/lib/home"
import { wordOfDay } from "@/lib/votd"

/* A believable, entirely made-up life for the public demo. Nothing here comes from the database. */

const at = (day: string, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return new Date(zonedStart(day).getTime() + (h * 60 + m) * 60_000).toISOString()
}
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() // 0 = Sun

const SCHEDULE: Record<number, [string, string, string, string | null][]> = {
  0: [["10:30", "13:00", "Sunday service", "Grace Fellowship"]],
  1: [["09:10", "10:05", "CSE 3901 · Web Apps", "Dreese Lab 264"], ["14:00", "15:00", "Capstone team sync", "Library 2nd floor"], ["18:00", "19:15", "Gym · push day", "RPAC"]],
  2: [["11:10", "12:30", "CSE 5526 · Neural Networks", "Evans Lab 2004"], ["16:00", "17:20", "CSE 5914 · Capstone", "Knowlton Hall 195"]],
  3: [["09:10", "10:05", "CSE 3901 · Web Apps", "Dreese Lab 264"], ["13:00", "13:45", "Recruiter call", null], ["18:00", "19:15", "Gym · pull day", "RPAC"]],
  4: [["11:10", "12:30", "CSE 5526 · Neural Networks", "Evans Lab 2004"], ["16:00", "17:20", "CSE 5914 · Capstone", "Knowlton Hall 195"], ["19:30", "21:00", "Bible study", "Campus ministry house"]],
  5: [["09:10", "10:05", "CSE 3901 · Web Apps", "Dreese Lab 264"], ["15:00", "16:00", "Coffee with a mentor", "Mission Coffee"]],
  6: [["14:00", "16:00", "Pickup basketball", "RPAC courts"]],
}

const VALUES = [
  { id: "v-faith", name: "Faith", why: "Everything else rests on this. Walk with God first." },
  { id: "v-gratitude", name: "Gratitude", why: "Notice the small good things before they pass." },
  { id: "v-courage", name: "Courage", why: "Do the hard, right thing even when it's uncomfortable." },
  { id: "v-people", name: "People", why: "Be present with family and friends. Time with them is the point." },
]

export async function loadDemo(): Promise<Home> {
  const today = isoDay()
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, { days: i }))
  const ago = (n: number) => shiftDay(today, { days: -n })
  const ahead = (months: number) => shiftDay(today, { months }).slice(0, 8) + "01"

  const events = days.flatMap((day) =>
    (SCHEDULE[weekday(day)] ?? []).map(([s, e, title, location], i) => ({ id: `ev-${day}-${i}`, title, start: at(day, s), end: at(day, e), allDay: false, location })),
  )

  const moment = (id: string, date: string, caption: string) => ({ id, moment_date: date, caption, photos: [], art: localArt(caption, date) })
  const moments = [
    moment("m-1", ago(2), "First snow on the Oval, walked to class in it"),
    moment("m-2", ago(5), "Late-night ramen after the capstone demo"),
    moment("m-3", ago(9), "Thanksgiving dinner with the whole family"),
    moment("m-4", ago(16), "Sunrise run along the river"),
    moment("m-5", ago(23), "Worship night with friends from church"),
    moment("m-6", ago(31), "Game day at the Shoe, we won"),
  ]

  const entries: RiverItem[] = [
    { kind: "entry", id: "e-1", date: ago(1), title: "Small wins", text: "Finished the capstone API today and the whole team stayed late to test it. Grateful for people who show up.", mood: 4 },
    { kind: "entry", id: "e-2", date: ago(4), title: null, text: "오늘은 조금 지쳤지만, 저녁에 친구랑 이야기하면서 마음이 많이 편해졌다. 감사한 하루.", mood: 3 },
    { kind: "entry", id: "e-3", date: ago(8), title: "Home for the break", text: "Mom made my favorite. Sat at the table way longer than we needed to, just talking.", mood: 5 },
    { kind: "entry", id: "e-4", date: ago(13), title: "Interview nerves", text: "Two interviews this week. Prepared hard, prayed harder. Whatever happens, I grew.", mood: 3 },
    { kind: "entry", id: "e-5", date: ago(27), title: "Why I'm building this", text: "Time moves so fast in senior year. I want a place to keep the days before they blur together.", mood: 4 },
  ]
  const chapterStart = ago(100)
  const river: RiverItem[] = [
    ...entries,
    ...moments.map((m) => ({ kind: "moment" as const, id: m.id, date: m.moment_date, caption: m.caption, photo: null, art: m.art })),
    { kind: "chapter" as const, id: "c-1", date: chapterStart, title: "Senior Year", subtitle: "The last fall on campus" },
  ].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))

  const savedVerses = [
    { id: "sv-1", reference: "2 Corinthians 5:7 · NIV", text: "For we live by faith, not by sight.", note: "My compass when the next step isn't clear." },
    { id: "sv-2", reference: "Psalm 90:12 · NIV", text: "Teach us to number our days, that we may gain a heart of wisdom.", note: null },
    { id: "sv-3", reference: "Proverbs 16:3 · NIV", text: "Commit to the LORD whatever you do, and he will establish your plans.", note: null },
  ]

  return {
    today,
    phase: phaseNow(),
    greeting: greeting(),
    dayLine: dayLine(),
    longDate: longDate(today),
    prompt: promptFor(today),
    chapter: { title: "Senior Year", subtitle: "The last fall on campus", day: daysBetween(chapterStart, today) + 1, since: shortDate(chapterStart) },
    entry: null,
    entryId: null,
    reflected: false,
    value: { name: VALUES[0].name, why: VALUES[0].why, goals: [] },
    verse: await wordOfDay([], today),
    savedVerses: { today: savedVerses[0], others: savedVerses.slice(1), count: savedVerses.length },
    calendar: { connected: true, today, days, tomorrow: zonedStart(days[1]).toISOString(), events },
    lifeGoals: [
      { id: "g-job", title: "A full-time software job I'm proud of", valueId: "v-courage", why: "To provide, grow as an engineer, and build a stable life.", next: "Follow up with three recruiters this week", due: ahead(6) },
      { id: "g-home", title: "A place of my own", valueId: "v-people", why: "A home where friends and family always have a seat.", next: "Start saving 20% of every paycheck", due: ahead(14) },
      { id: "g-gym", title: "Work out consistently, 4× a week", valueId: "v-gratitude", why: "Take care of the body I've been given.", next: "Push / pull / legs / run, same times every week", due: null },
      { id: "g-balance", title: "A balanced life: work, rest, people, God", valueId: "v-faith", why: "Success means nothing if I lose what matters on the way.", next: "Keep Sundays free from work", due: null },
    ],
    values: VALUES,
    prayers: [
      { id: "p-1", body: "Mom's health and peace" },
      { id: "p-2", body: "My capstone team as we finish strong" },
    ],
    openPrayers: 2,
    readToday: null,
    moments,
    memories: [{ id: "mem-1", kind: "entry", label: "A year ago", date: shiftDay(today, { years: -1 }), text: "Junior year finals. Tired, but I can feel myself becoming who I want to be.", href: "#", photo: null, art: null }],
    thoughts: [
      { id: "t-1", body: "Call grandma this weekend" },
      { id: "t-2", body: "Idea: a month-in-review page for Inae" },
    ],
    week: [],
    river,
  }
}
