"use client"

/* eslint-disable @next/next/no-img-element -- private, signed URLs */

import { useRef } from "react"
import Link from "next/link"
import { motion, useMotionTemplate, useScroll, useTransform } from "motion/react"

import MomentArtView from "@/components/moment-art"
import { MOOD_COLORS } from "@/lib/types"
import type { RiverItem } from "@/lib/home"

const monthOf = (d: string) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`))
const dayOf = (d: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`))
const tilt = (id: string) => ((id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 7) - 3 // −3°…3°

/** Each memory sharpens as it reaches the middle of the screen and softens as it leaves. */
function Focus({ children, side }: { children: React.ReactNode; side: "left" | "right" | "full" }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const opacity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.15, 1, 1, 0.15])
  const blurPx = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [8, 0, 0, 8])
  const scale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.92, 1, 1, 0.94])
  const y = useTransform(scrollYProgress, [0, 1], [40, -40])
  const filter = useMotionTemplate`blur(${blurPx}px)`
  const place = side === "full" ? "md:col-span-2" : side === "left" ? "md:col-start-1 md:pr-14 md:text-right" : "md:col-start-2 md:pl-14"
  return (
    <motion.div ref={ref} style={{ opacity, filter, scale, y }} className={`relative pl-10 md:pl-0 ${place}`}>
      {children}
    </motion.div>
  )
}

function Item({ item, side }: { item: RiverItem; side: "left" | "right" }) {
  if (item.kind === "chapter")
    return (
      <Focus side="full">
        <div className="py-10 text-center">
          <p className="label text-rose">A new chapter · {dayOf(item.date)}</p>
          <p className="mt-4 font-serif text-5xl text-ink md:text-7xl">{item.title}</p>
          {item.subtitle && <p className="mt-3 text-ink-soft">{item.subtitle}</p>}
        </div>
      </Focus>
    )

  const dot = (
    <span
      className={`absolute top-2 h-3 w-3 rounded-full ring-4 ring-paper left-[0.225rem] ${side === "left" ? "md:left-auto md:right-[-0.375rem]" : "md:left-[-0.375rem]"}`}
      style={{ background: item.kind === "entry" ? (item.mood ? MOOD_COLORS[item.mood - 1] : "var(--ink-soft)") : "var(--sage)" }}
    />
  )

  if (item.kind === "entry")
    return (
      <Focus side={side}>
        {dot}
        <Link href={`/journal/${item.id}`} className="group block">
          <p className="label">{dayOf(item.date)}</p>
          {item.title && <p className="mt-2 font-serif text-2xl text-ink group-hover:text-rose md:text-3xl">{item.title}</p>}
          <p className={`mt-2 font-serif leading-relaxed text-ink-soft ${item.title ? "text-lg" : "text-2xl text-ink"}`}>{item.text}</p>
        </Link>
      </Focus>
    )

  return (
    <Focus side={side}>
      {dot}
      <Link href={`/moments?m=${item.id}`} className={`group inline-block ${side === "left" ? "md:ml-auto" : ""}`}>
        {/* a polaroid */}
        <motion.figure
          className="w-60 bg-[#fbf8f2] p-3 pb-4 shadow-lift dark:bg-[#ece6dc] md:w-72"
          style={{ rotate: tilt(item.id) }}
          whileHover={{ rotate: 0, scale: 1.03, y: -4 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
        >
          <div className="aspect-square overflow-hidden bg-[#e9e3d8]">
            {item.photo ? (
              <img src={item.photo} alt={item.caption ?? ""} className="h-full w-full object-cover" />
            ) : item.art ? (
              <MomentArtView art={item.art} seed={item.id} className="h-full w-full" />
            ) : null}
          </div>
          <figcaption className="mt-3 text-left font-serif text-base leading-snug text-[#3a302a]">{item.caption || "A moment"}</figcaption>
          <p className="mt-1 text-left text-[10px] uppercase tracking-wider text-[#8a7f75]">{dayOf(item.date)}</p>
        </motion.figure>
      </Link>
    </Focus>
  )
}

/** The months of your life, newest first: sticky month names, memories alternating sides of the line. */
export function RiverMonths({ river }: { river: RiverItem[] }) {
  // group by month for the sticky headers
  // (and alternate sides, skipping chapters, which span both)
  const months: { month: string; items: { it: RiverItem; side: "left" | "right" }[] }[] = []
  let alt = 0
  for (const it of river.slice(0, 80)) {
    const m = monthOf(it.date)
    if (months.at(-1)?.month !== m) months.push({ month: m, items: [] })
    months.at(-1)!.items.push({ it, side: it.kind === "chapter" ? "left" : alt++ % 2 ? "right" : "left" })
  }

  return (
    <>
    {months.map(({ month, items }) => (
      <section key={month} className="relative">
        <div className="sticky top-16 z-10 flex justify-start py-6 pl-10 md:justify-center md:pl-0">
          <span className="rounded-full border border-line/70 bg-paper/80 px-4 py-1.5 font-serif text-sm text-ink shadow-soft backdrop-blur-md">{month}</span>
        </div>
        <div className="grid gap-20 pb-20 md:grid-cols-2 md:gap-x-0 md:gap-y-24">
          {items.map(({ it, side }) => (
            <Item key={`${it.kind}-${it.id}`} item={it} side={side} />
          ))}
        </div>
      </section>
    ))}
    </>
  )
}
