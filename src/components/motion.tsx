"use client"

import { motion, type HTMLMotionProps, type Variants } from "motion/react"

/** Shared easing: quick to start, soft to land. */
export const EASE = [0.22, 1, 0.36, 1] as const
export const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.03 } },
}

const item: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: EASE } },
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

/** A card that rises in with its siblings and lifts slightly under the pointer. */
export function Card({ children, className = "", lift = true, ...props }: HTMLMotionProps<"section"> & { lift?: boolean }) {
  return (
    <motion.section
      variants={item}
      whileHover={lift ? { y: -3, transition: SPRING } : undefined}
      className={`card ${lift ? "card-hover" : ""} ${className}`}
      {...props}
    >
      {children}
    </motion.section>
  )
}

/** Fades up the first time it scrolls into view. */
export function InView({ children, delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay }}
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
    <motion.span initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className={className} aria-label={text}>
      {words.map((w, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block whitespace-pre"
          variants={{
            hidden: { opacity: 0, y: "0.35em", filter: "blur(6px)" },
            show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
          }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </motion.span>
  )
}
