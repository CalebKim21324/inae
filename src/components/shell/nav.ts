import { BookOpen, Feather, Images, Sun, Waypoints } from "lucide-react"

/** Main sections. More arrive as they're built (Values, Faith). */
export const NAV = [
  { href: "/", label: "Today", icon: Sun },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/moments", label: "Moments", icon: Images },
  { href: "/timeline", label: "Timeline", icon: Waypoints },
  { href: "/thoughts", label: "Thoughts", icon: Feather },
] as const

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href))
