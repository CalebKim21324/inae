"use client"

import { useEffect, type PointerEvent, type ReactNode } from "react"
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type HTMLMotionProps, type Variants } from "motion/react"

/** Shared easing: quick to start, soft to land. */
export const EASE = [0.22, 1, 0.36, 1] as const
export const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
}

const item: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
}

/** Children marked <Item> fade up one after another. */
export function Stagger({ children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div initial="hidden" animate="show" variants={container} {...props}>
      {children}
    </motion.div>
  )
}

export function Item({ children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div variants={item} {...props}>
      {children}
    </motion.div>
  )
}

/** Cards float up out of a soft blur, on a spring. */
const cardIn: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.97, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { type: "spring", stiffness: 160, damping: 22, mass: 0.9 } },
}

/**
 * A card that floats in with its siblings and feels alive under the pointer:
 * a soft light follows the mouse, and the card tilts a touch toward it.
 * On touch it gives a gentle press instead. Reduced motion turns it all off.
 */
export function Card({ children, className = "", lift = true, ...props }: Omit<HTMLMotionProps<"section">, "children"> & { lift?: boolean; children?: ReactNode }) {
  const reduce = useReducedMotion()
  const rx = useSpring(0, { stiffness: 180, damping: 18 })
  const ry = useSpring(0, { stiffness: 180, damping: 18 })
  const mx = useMotionValue(50)
  const my = useMotionValue(30)
  const glow = useMotionTemplate`radial-gradient(520px circle at ${mx}% ${my}%, color-mix(in oklab, var(--rose) 10%, transparent), transparent 62%)`

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    mx.set(px * 100)
    my.set(py * 100)
    if (lift) {
      ry.set((px - 0.5) * 3.5)
      rx.set(-(py - 0.5) * 3.5)
    }
  }
  const onLeave = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.section
      variants={cardIn}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      whileHover={lift && !reduce ? { y: -4, transition: SPRING } : undefined}
      whileTap={reduce ? undefined : { scale: 0.992 }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      className={`card group/card relative isolate ${lift ? "card-hover" : ""} ${className}`}
      {...props}
    >
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover/card:opacity-100" style={{ background: glow }} />
      {children}
    </motion.section>
  )
}

/** A section heading whose rule draws itself in. */
export function SectionLine({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={item} className={`flex items-center gap-4 pt-6 ${className}`}>
      <p className="label shrink-0">{children}</p>
      <motion.span
        className="h-px flex-1 origin-left bg-gradient-to-r from-rose/40 via-line to-transparent"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, ease: EASE }}
      />
    </motion.div>
  )
}

/** A number that counts up to its value. */
export function CountUp({ value, className = "", duration = 1.2 }: { value: number; className?: string; duration?: number }) {
  const mv = useMotionValue(0)
  const shown = useTransform(mv, (v) => Math.round(v))
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: EASE })
    return () => c.stop()
  }, [mv, value, duration])
  return <motion.span className={className}>{shown}</motion.span>
}

/** Fades up the first time it scrolls into view. */
export function InView({ children, delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.5, ease: EASE, delay }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

/** Reveals a headline word by word. */
export function Words({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ")
  return (
    <motion.span initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }} className={className} aria-label={text}>
      {words.map((w, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block whitespace-pre"
          variants={{
            hidden: { opacity: 0, y: "0.35em", filter: "blur(6px)" },
            show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: EASE } },
          }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </motion.span>
  )
}
