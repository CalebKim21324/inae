import Link from "next/link"

import Logo from "@/components/logo"

/** The demo: Today with sample data, a small note that says so, and a way to the code. */
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      {children}
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-40" />
      <div className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
        <div className="flex items-center gap-3 rounded-full border border-line/60 bg-paper/85 py-2 pl-4 pr-2 text-xs text-ink-soft shadow-lift backdrop-blur-xl">
          <Logo size={11} />
          <span>
            <span className="font-medium text-ink">Demo</span> · a made-up life, nothing is saved
          </span>
          <Link href="https://github.com/CalebKim21324/inae" className="rounded-full bg-ink px-3 py-1.5 font-medium text-paper">
            View code
          </Link>
        </div>
      </div>
    </div>
  )
}
