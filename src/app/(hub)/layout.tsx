import Sidebar from "@/components/shell/sidebar"
import MobileNav from "@/components/shell/mobile-nav"
import QuickCapture from "@/components/shell/quick-capture"
import PhaseSky from "@/components/phase-sky"
import { phaseNow } from "@/lib/dates"

/** Signed-in app shell: sidebar on desktop, top bar + bottom tabs on phone. */
export default function HubLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="md:flex">
      <PhaseSky initial={phaseNow()} />
      <Sidebar />
      <div className="min-w-0 flex-1">
        <MobileNav />
        <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 md:px-10 md:pb-16 md:pt-12 xl:px-14">{children}</main>
      </div>
      <QuickCapture />
    </div>
  )
}
