"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { BookOpen, Compass, Feather, HandHeart, Images, LogOut, MoreHorizontal, Plus, Waypoints } from "lucide-react"

import { signOut } from "@/app/(hub)/actions"
import { SPRING } from "@/components/motion"
import Logo from "@/components/logo"
import { openCapture } from "@/components/shell/quick-capture"
import ThemeToggle from "@/components/shell/theme-toggle"
import { isActive } from "@/components/shell/nav"

const LINKS = [
  { href: "/journal", label: "Journal", Icon: BookOpen },
  { href: "/moments", label: "Moments", Icon: Images },
  { href: "/timeline", label: "Timeline", Icon: Waypoints },
  { href: "/values", label: "Goals", Icon: Compass },
  { href: "/faith", label: "Faith", Icon: HandHeart },
]

/**
 * The way around, instead of a sidebar: one quiet pill floating at the bottom
 * (Today, your sections, capture), and a small menu in the corner for the rest.
 * On a phone it tucks away while you type.
 */
export default function FloatingNav() {
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  const [typing, setTyping] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMenu(false), [pathname])

  // close the corner menu on outside tap / Escape
  useEffect(() => {
    if (!menu) return
    const onDown = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false)
    document.addEventListener("pointerdown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [menu])

  // while typing on a phone, the keyboard needs the room
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "file", "range"].includes(el.type)) || (el instanceof HTMLElement && el.isContentEditable)
    const onIn = (e: FocusEvent) => setTyping(isField(e.target) && window.matchMedia("(max-width: 767px)").matches)
    const onOut = () => setTyping(false)
    document.addEventListener("focusin", onIn)
    document.addEventListener("focusout", onOut)
    return () => {
      document.removeEventListener("focusin", onIn)
      document.removeEventListener("focusout", onOut)
    }
  }, [])

  const home = pathname === "/"

  return (
    <>
      {/* corner menu */}
      <div ref={menuRef} className="fixed right-4 top-4 z-50 md:right-6 md:top-5">
        <motion.button
          type="button"
          onClick={() => setMenu((m) => !m)}
          whileTap={{ scale: 0.92 }}
          aria-label="More"
          aria-expanded={menu}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line/60 bg-paper/70 text-ink-soft shadow-soft backdrop-blur-xl hover:text-ink"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" />
        </motion.button>
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-line bg-surface p-2 shadow-lift"
            >
              <Link href="/thoughts" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-soft hover:bg-raised hover:text-ink">
                <Feather className="h-4 w-4 text-rose" /> Thoughts
              </Link>
              <div className="my-1 px-3 py-2">
                <ThemeToggle compact />
              </div>
              <form action={signOut}>
                <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-raised hover:text-ink">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* the pill */}
      <motion.nav
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: typing ? 0 : 1, y: typing ? 80 : 0 }}
        transition={SPRING}
        className={`fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4 ${typing ? "pointer-events-none" : ""}`}
      >
        <div className="flex items-center gap-0.5 rounded-full border border-line/60 bg-paper/80 p-1.5 shadow-lift backdrop-blur-xl">
          <Link href="/" aria-label="Today" title="Today" className="relative flex h-11 items-center justify-center rounded-full px-3.5">
            {home && <motion.span layoutId="nav-on" transition={SPRING} className="absolute inset-0 rounded-full bg-raised" />}
            <span className="relative">
              <Logo size={12} />
            </span>
          </Link>
          {LINKS.map(({ href, label, Icon }) => {
            const on = isActive(pathname, href)
            return (
              <Link key={href} href={href} aria-label={label} title={label} className={`group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${on ? "text-ink" : "text-muted hover:text-ink"}`}>
                {on && <motion.span layoutId="nav-on" transition={SPRING} className="absolute inset-0 rounded-full bg-raised" />}
                <Icon className="relative h-[18px] w-[18px] transition-transform group-hover:-translate-y-0.5" />
                {on && <motion.span layoutId="nav-dot" transition={SPRING} className="absolute bottom-1 h-1 w-1 rounded-full bg-rose" />}
              </Link>
            )
          })}
          <motion.button
            type="button"
            onClick={openCapture}
            whileTap={{ scale: 0.9 }}
            whileHover={{ rotate: 90 }}
            transition={SPRING}
            aria-label="Capture a thought"
            title="Capture a thought (Ctrl K)"
            className="ml-1 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-paper shadow-soft"
          >
            <Plus className="h-[18px] w-[18px]" />
          </motion.button>
        </div>
      </motion.nav>
    </>
  )
}
