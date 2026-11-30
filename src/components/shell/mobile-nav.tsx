"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "motion/react"
import { Compass, Feather, HandHeart, Plus } from "lucide-react"

import Logo from "@/components/logo"
import { SPRING } from "@/components/motion"
import { NAV, isActive } from "@/components/shell/nav"
import { openCapture } from "@/components/shell/quick-capture"
import ThemeToggle from "@/components/shell/theme-toggle"

/** Phone: a slim top bar (thoughts + theme) and bottom tabs with capture in the middle. */
export default function MobileNav() {
  const pathname = usePathname()
  const top = ["/thoughts", "/values", "/faith"]
  const tabs = NAV.filter((n) => !top.includes(n.href))
  const left = tabs.slice(0, 2)
  const right = tabs.slice(2)

  const tab = ({ href, label, icon: Icon }: (typeof NAV)[number]) => {
    const active = isActive(pathname, href)
    return (
      <Link key={href} href={href} className={`press relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] ${active ? "text-ink" : "text-muted"}`}>
        {active && <motion.span layoutId="tab-bar" transition={SPRING} className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-rose" />}
        <motion.span animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} transition={SPRING}>
          <Icon className={`h-5 w-5 ${active ? "text-rose" : ""}`} />
        </motion.span>
        {label}
      </Link>
    )
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-paper/85 px-5 py-2.5 backdrop-blur-md md:hidden">
        <Link href="/" className="group flex items-center gap-2 font-serif text-2xl text-ink">
          <Logo size={16} />
          Inae
        </Link>
        <div className="flex items-center gap-1.5">
          {[
            { href: "/thoughts", label: "Thoughts", Icon: Feather },
            { href: "/values", label: "Values", Icon: Compass },
            { href: "/faith", label: "Faith", Icon: HandHeart },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-label={label}
              className={`press flex h-8 w-8 items-center justify-center rounded-full ${isActive(pathname, href) ? "bg-rose-soft text-rose" : "text-muted"}`}
            >
              <Icon className="h-4 w-4" />
            </Link>
          ))}
          <ThemeToggle compact />
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-line/70 bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        {left.map(tab)}
        <div className="flex flex-1 justify-center">
          <motion.button
            type="button"
            onClick={openCapture}
            aria-label="Capture a thought"
            whileTap={{ scale: 0.9, rotate: 90 }}
            transition={SPRING}
            className="-mt-5 flex h-13 w-13 items-center justify-center rounded-full bg-ink text-paper shadow-lift"
          >
            <Plus className="h-5 w-5" />
          </motion.button>
        </div>
        {right.map(tab)}
      </nav>
    </>
  )
}
