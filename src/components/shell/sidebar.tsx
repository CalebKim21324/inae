"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogOut, Plus } from "lucide-react"

import { signOut } from "@/app/(hub)/actions"
import { NAV, isActive } from "@/components/shell/nav"
import { openCapture } from "@/components/shell/quick-capture"
import ThemeToggle from "@/components/shell/theme-toggle"

/** Desktop sidebar: wordmark, sections, capture, theme, sign out. */
export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-5 py-8 md:flex">
      <Link href="/" className="px-2">
        <span className="font-serif text-3xl text-ink">Inae</span>
        <span className="ml-2 text-xs text-muted">인애</span>
      </Link>

      <button
        type="button"
        onClick={openCapture}
        className="mt-8 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-muted transition-colors hover:border-rose/50 hover:text-ink"
      >
        <Plus className="h-4 w-4" />
        Capture a thought
        <kbd className="ml-auto font-mono text-[10px] text-muted">Ctrl K</kbd>
      </button>

      <nav className="mt-6 flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active ? "bg-rose-soft font-medium text-ink" : "text-ink-soft hover:bg-surface hover:text-ink"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-rose" : "text-muted"}`} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto flex items-center gap-1 px-1">
        <ThemeToggle />
        <form action={signOut}>
          <button
            type="submit"
            title="Sign out"
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  )
}
