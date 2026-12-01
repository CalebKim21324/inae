"use client"

import { useRef } from "react"
import Link from "next/link"
import { motion, useScroll, useSpring } from "motion/react"
/* eslint-disable @next/next/no-img-element -- private, signed URLs */
import { ArrowRight, CalendarDays, Compass, Feather, HandHeart, Moon, Waypoints } from "lucide-react"

import EveningReflection from "@/components/home/evening-reflection"
import LiveClock from "@/components/home/live-clock"
import MomentArtView from "@/components/moment-art"
import { Words } from "@/components/motion"
import type { Home } from "@/lib/home"
import Carrying from "./carrying"
import DayTimeline from "./day-timeline"
import LifeGoals from "./life-goals"
import { RiverMonths } from "./river"
import Sky from "./sky"

const EASE = [0.22, 1, 0.36, 1] as const

const dayOf = (d: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`))

/** A stop on the river: its name sits on the line, the content floats over it. */
function Station({ label, Icon, children, column = false }: { label: string; Icon: typeof Feather; children: React.ReactNode; column?: boolean }) {
  return (
    <section className={`relative ${column ? "min-w-0 pb-14 md:pb-20" : "pb-16 md:pb-24"}`}>
      <motion.div
        className={`relative z-10 flex justify-start py-6 pl-10 ${column ? "md:pl-0" : "md:justify-center md:pl-0"}`}
        initial={{ opacity: 0, scale: 0.85 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 240, damping: 20 }}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-paper px-4 py-1.5 text-sm text-ink shadow-soft">
          <Icon className="h-3.5 w-3.5 text-rose" /> {label}
        </span>
      </motion.div>
      <motion.div
        className={column ? "relative z-[1] pl-10 md:pl-0" : "relative z-[1] mx-auto max-w-2xl pl-10 md:rounded-[2rem] md:bg-paper md:px-12 md:py-10"}
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-10% 0px" }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        {children}
      </motion.div>
    </section>
  )
}

/**
 * Sky + River. The first screen is the sky at this minute with the word of the day;
 * then a river runs down from it, stopping at today (your day, your page, what you're
 * working toward) before flowing on into everything you've kept.
 */
export default function Flow({ home, timeZone, minutes, clock }: { home: Home; timeZone: string; minutes: number; clock: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end end"] })
  const grow = useSpring(scrollYProgress, { stiffness: 80, damping: 24 })
  const pages = home.river.filter((r) => r.kind === "entry").slice(0, 3)
  const evening = home.phase === "golden" || home.phase === "night"

  return (
    <>
      <Sky timeZone={timeZone} initialMinutes={minutes}>
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-end px-6 pb-28 md:px-10 md:pb-20">
          <motion.p className="font-mono text-[11px] uppercase tracking-[0.25em] opacity-70" initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 0.3, duration: 1 }}>
            {home.longDate}
            {home.chapter && <span className="ml-3 hidden sm:inline">· {home.chapter.title} · day {home.chapter.day}</span>}
          </motion.p>
          <h1 className="mt-3 font-serif text-[3rem] leading-[0.95] tracking-tight md:text-[5.5rem]">
            <Words text={`${home.greeting}.`} />
          </h1>

          <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            {/* the word of the day */}
            <motion.figure className="relative max-w-lg pl-6" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 1.2, ease: EASE }}>
              {/* a bar of light that draws itself down beside the verse */}
              <motion.span
                aria-hidden
                className="absolute inset-y-1 left-0 w-[3px] origin-top rounded-full bg-gradient-to-b from-[#f6c27a] via-rose to-transparent shadow-[0_0_14px_rgba(246,194,122,0.55)]"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 1.2, duration: 1.4, ease: EASE }}
              />
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.28em] opacity-70">
                <span className="text-[#f6c27a]">✦</span> Word of the day
              </p>
              <blockquote className="mt-3 font-serif text-xl leading-snug md:text-[1.65rem] md:leading-snug">{home.verse.text}</blockquote>
              <figcaption className="mt-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] opacity-70">
                <span className="h-px w-8 bg-current opacity-60" />
                {"link" in home.verse && home.verse.link ? (
                  <a href={home.verse.link} target="_blank" rel="noreferrer" className="hover:opacity-100">
                    {home.verse.reference}
                  </a>
                ) : (
                  home.verse.reference
                )}
              </figcaption>
            </motion.figure>
            <motion.div
              className="shrink-0 [&_.label]:!text-current [&_.text-ink-soft]:!text-current [&_.text-ink]:!text-current [&_.text-muted]:!text-current/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3, duration: 1 }}
            >
              <LiveClock timeZone={timeZone} initial={clock} />
            </motion.div>
          </div>
        </div>
      </Sky>

      <div ref={ref} className="relative mx-auto max-w-6xl px-6 pb-44 pt-4 md:px-10">
        {/* the river, running down from the sky and filling as you go */}
        <div className="absolute bottom-0 left-[2.1rem] top-0 w-px bg-line md:left-1/2" />
        <motion.div className="absolute bottom-0 left-[2.1rem] top-0 w-px origin-top bg-gradient-to-b from-rose via-rose/60 to-sage md:left-1/2" style={{ scaleY: grow }} />

        {/* Two columns on a laptop (the river runs between them); one on a phone, in this order. */}
        <div className="md:grid md:grid-cols-2 md:gap-x-14">
          <Station column label="Working toward" Icon={Compass}>
            <LifeGoals goals={home.lifeGoals} values={home.values} />
          </Station>

          <Station column label="Your day" Icon={CalendarDays}>
            <DayTimeline events={home.calendar.events} days={home.calendar.days} today={home.calendar.today} timeZone={timeZone} connected={home.calendar.connected} />
          </Station>

          <div className="min-w-0">
            {evening && (
              <Station column label="Before you rest" Icon={Moon}>
                <div className="-m-6 md:-m-7">
                  <EveningReflection reflected={home.reflected} entryId={home.entryId} />
                </div>
              </Station>
            )}

            <Station column label="Today's page" Icon={Feather}>
              <Link href={home.entry ? `/journal/${home.entry.id}` : "/journal"} className="group block">
                {home.entry ? (
                  <>
                    <p className="font-serif text-3xl leading-snug text-ink">{home.entry.title || home.entry.text}</p>
                    {home.entry.title && <p className="mt-3 text-ink-soft">{home.entry.text}</p>}
                  </>
                ) : (
                  <p className="font-serif text-3xl leading-snug text-ink md:text-4xl">{home.prompt}</p>
                )}
                <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-soft transition-transform group-hover:-translate-y-0.5">
                  {home.entry ? "Keep writing" : "Begin writing"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
              {pages.length > 0 && (
                <ul className="mt-8 space-y-3 border-t border-line pt-5">
                  {pages.map(
                    (p) =>
                      p.kind === "entry" && (
                        <li key={p.id}>
                          <Link href={`/journal/${p.id}`} className="group flex items-baseline gap-4">
                            <span className="w-20 shrink-0 text-xs text-muted">{dayOf(p.date)}</span>
                            <span className="truncate font-serif text-lg text-ink-soft group-hover:text-rose">{p.title || p.text}</span>
                          </Link>
                        </li>
                      ),
                  )}
                </ul>
              )}
            </Station>
          </div>

          <Station column label="Carrying" Icon={HandHeart}>
            <Carrying verses={home.savedVerses} goals={home.lifeGoals} prayers={home.prayers} thoughts={home.thoughts} />
          </Station>
        </div>

        <Station label="Before" Icon={Waypoints}>
          {home.memories.length > 0 ? (
            <div className="space-y-8">
              {home.memories.map((m) => (
                <Link key={m.id} href={m.href} className="group flex items-center gap-5">
                  {(m.photo || m.art) && (
                    <span className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-raised shadow-soft">
                      {m.photo ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : <MomentArtView art={m.art!} seed={m.id} still className="h-full w-full" />}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="label block text-rose">{m.label} today</span>
                    <span className="mt-2 block font-serif text-2xl leading-snug text-ink group-hover:text-rose">&ldquo;{m.text}&rdquo;</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-center font-serif text-xl text-ink-soft md:text-2xl">Everything you&apos;ve kept, flowing back from today.</p>
          )}
        </Station>

        <RiverMonths river={home.river} />
      </div>
    </>
  )
}
