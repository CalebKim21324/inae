import { BookOpen, Compass, Feather, HandHeart, Images, Sun, Waypoints } from "lucide-react"

/** Main sections. */
export const NAV = [
  { href: "/", label: "Today", icon: Sun },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/moments", label: "Moments", icon: Images },
  { href: "/timeline", label: "Timeline", icon: Waypoints },
  { href: "/thoughts", label: "Thoughts", icon: Feather },
  { href: "/values", label: "Values", icon: Compass },
  { href: "/faith", label: "Faith", icon: HandHeart },
] as const

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href))
