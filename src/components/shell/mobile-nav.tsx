"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Plus } from "lucide-react"

import { NAV, isActive } from "@/components/shell/nav"
import { openCapture } from "@/components/shell/quick-capture"
import ThemeToggle from "@/components/shell/theme-toggle"

/** Phone: a slim top bar and a bottom tab bar with a capture button in the middle. */
export default function MobileNav() {
  const pathname = usePathname()
  const [first, ...rest] = NAV
  const left = [first, rest[0]]
  const right = rest.slice(1)

  const tab = ({ href, label, icon: Icon }: (typeof NAV)[number]) => {
    const active = isActive(pathname, href)
    return (
      <Link key={href} href={href} className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] ${active ? "text-ink" : "text-muted"}`}>
        <Icon className={`h-5 w-5 ${active ? "text-rose" : ""}`} />
        {label}
      </Link>
    )
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-5 py-3 backdrop-blur md:hidden">
        <Link href="/" className="font-serif text-2xl text-ink">
          Inae
        </Link>
        <ThemeToggle />
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {left.map(tab)}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={openCapture}
            aria-label="Capture a thought"
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-paper shadow-lg active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
        {right.map(tab)}
      </nav>
    </>
  )
}
