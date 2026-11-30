"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "motion/react"
import { LogOut, Plus } from "lucide-react"

import { signOut } from "@/app/(hub)/actions"
import { SPRING } from "@/components/motion"
import { NAV, isActive } from "@/components/shell/nav"
import { openCapture } from "@/components/shell/quick-capture"
import ThemeToggle from "@/components/shell/theme-toggle"
import Logo from "@/components/logo"

/** Desktop sidebar: wordmark, capture, sections, theme, sign out. */
export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line/70 bg-paper/40 px-5 py-8 backdrop-blur-sm md:flex">
      <Link href="/" className="group flex items-center gap-2.5 px-2">
        <Logo size={20} />
        <span className="font-serif text-3xl text-ink">Inae</span>
        <span className="mt-1.5 text-xs text-muted transition-colors group-hover:text-rose">인애</span>
      </Link>

      <button
        type="button"
        onClick={openCapture}
        className="press mt-8 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-muted shadow-soft hover:border-rose/40 hover:text-ink"
      >
        <Plus className="h-4 w-4 text-rose" />
        Capture a thought
        <kbd className="ml-auto rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">Ctrl K</kbd>
      </button>

      <nav className="mt-6 flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active ? "font-medium text-ink" : "text-ink-soft hover:text-ink"
              }`}
            >
              {active && <motion.span layoutId="nav-pill" transition={SPRING} className="absolute inset-0 rounded-lg bg-rose-soft" />}
              <Icon className={`relative h-4 w-4 transition-colors ${active ? "text-rose" : "text-muted"}`} />
              <span className="relative">{label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <ThemeToggle />
        <form action={signOut}>
          <button type="submit" className="press flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted hover:bg-surface hover:text-ink">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
