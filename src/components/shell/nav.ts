import { BookOpen, Feather, Sun } from "lucide-react"

/** Main sections. More arrive as they're built (Moments, Timeline, Values, Faith). */
export const NAV = [
  { href: "/", label: "Today", icon: Sun },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/thoughts", label: "Thoughts", icon: Feather },
] as const

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href))
