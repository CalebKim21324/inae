import FloatingNav from "@/components/shell/floating-nav"
import QuickCapture from "@/components/shell/quick-capture"

/** Today is full-bleed (the sky reaches the edges), with the same floating menu as every page. */
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      {children}
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-40" />
      <FloatingNav />
      <QuickCapture />
    </div>
  )
}
