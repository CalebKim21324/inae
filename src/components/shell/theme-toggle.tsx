"use client"

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { motion } from "motion/react"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { SPRING } from "@/components/motion"

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

type Choice = (typeof OPTIONS)[number]["value"]

/**
 * Light / Dark / System. Switching paints the new theme in a circle that
 * grows from where you tapped (View Transitions), with an instant fallback.
 */
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme, systemTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const current: Choice = mounted ? ((theme as Choice) ?? "system") : "system"

  const choose = (next: Choice, e: React.MouseEvent) => {
    if (next === current) return
    const resolvedNext = next === "system" ? systemTheme : next
    const apply = () => {
      // Flip the class right away so the snapshot shows the new theme.
      document.documentElement.classList.toggle("dark", resolvedNext === "dark")
      flushSync(() => setTheme(next))
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!document.startViewTransition || reduce) return apply()

    const x = e.clientX
    const y = e.clientY
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const t = document.startViewTransition(apply)
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
      )
    })
  }

  return (
    <div role="radiogroup" aria-label="Theme" className={`relative flex items-center rounded-full border border-line bg-surface p-0.5 ${compact ? "" : "w-full"}`}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const on = current === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={label}
            title={label}
            onClick={(e) => choose(value, e)}
            className={`press relative flex h-7 items-center justify-center gap-1.5 rounded-full text-xs ${compact ? "w-8" : "flex-1"} ${
              on ? "text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {on && mounted && (
              <motion.span layoutId={compact ? "theme-pill-m" : "theme-pill"} transition={SPRING} className="absolute inset-0 rounded-full bg-rose-soft" />
            )}
            <motion.span key={on ? "on" : "off"} initial={on ? { rotate: -60, scale: 0.6 } : false} animate={{ rotate: 0, scale: 1 }} transition={SPRING} className="relative">
              <Icon className="h-3.5 w-3.5" />
            </motion.span>
            {!compact && <span className="relative">{label}</span>}
          </button>
        )
      })}
    </div>
  )
}
