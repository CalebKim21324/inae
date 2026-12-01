import FloatingNav from "@/components/shell/floating-nav"
import QuickCapture from "@/components/shell/quick-capture"
import PhaseSky from "@/components/phase-sky"
import { phaseNow } from "@/lib/dates"

/** Every other page: soft light that follows the day, a floating menu, a whisper of paper grain. */
export default function HubLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <PhaseSky initial={phaseNow()} />
      <main className="mx-auto w-full max-w-6xl px-5 pb-36 pt-20 md:px-10 xl:px-14">{children}</main>
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-40" />
      <FloatingNav />
      <QuickCapture />
    </div>
  )
}
