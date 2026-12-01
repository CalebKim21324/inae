"use client"

import { motion } from "motion/react"
import { Check, X } from "lucide-react"

import type { Fix } from "@/lib/proofread"
import { EASE } from "@/components/motion"

/** Apply fixes in order, each found after the previous one (falls back to anywhere). */
export function applyFixes(text: string, fixes: Fix[]) {
  let out = text
  let cursor = 0
  for (const f of fixes) {
    let at = out.indexOf(f.original, cursor)
    if (at < 0) at = out.indexOf(f.original)
    if (at < 0) continue
    out = out.slice(0, at) + f.fixed + out.slice(at + f.original.length)
    cursor = at + f.fixed.length
  }
  return out
}

/** Character diff of two short strings: kept, added and removed runs. */
function diff(a: string, b: string) {
  const A = [...a]
  const B = [...b]
  const L = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0))
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const parts: { t: "=" | "+" | "-"; s: string }[] = []
  const push = (t: "=" | "+" | "-", s: string) => {
    const last = parts.at(-1)
    if (last?.t === t) last.s += s
    else parts.push({ t, s })
  }
  let i = 0
  let j = 0
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      push("=", A[i++])
      j++
    } else if (L[i + 1][j] >= L[i][j + 1]) push("-", A[i++])
    else push("+", B[j++])
  }
  while (i < A.length) push("-", A[i++])
  while (j < B.length) push("+", B[j++])
  return parts
}

/** One fix, drawn as a single line: removed in rose, added in sage, spaces made visible. */
function Change({ fix }: { fix: Fix }) {
  return (
    <span className="font-serif text-base text-ink-soft">
      {diff(fix.original, fix.fixed).map((p, i) =>
        p.t === "=" ? (
          <span key={i}>{p.s}</span>
        ) : p.t === "+" ? (
          <span key={i} className="rounded-sm bg-sage-soft text-sage">
            {p.s.replace(/ /g, "␣")}
          </span>
        ) : (
          <span key={i} className="text-rose line-through decoration-rose/60">
            {p.s.replace(/ /g, "␣")}
          </span>
        ),
      )}
    </span>
  )
}

export default function ProofreadPanel({
  fixes,
  onApply,
  onSkip,
  onClose,
}: {
  fixes: Fix[]
  onApply: (fixes: Fix[]) => void
  onSkip: (index: number) => void
  onClose: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="card mt-4 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink">
          {fixes.length === 0 ? "Spacing and spelling look good." : `${fixes.length} ${fixes.length === 1 ? "fix" : "fixes"} to look over`}
        </p>
        <div className="flex items-center gap-1">
          {fixes.length > 0 && (
            <button type="button" onClick={() => onApply(fixes)} className="press inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-paper">
              <Check className="h-3.5 w-3.5" /> Apply all
            </button>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {fixes.length > 0 && (
        <ul className="mt-3 max-h-56 space-y-1 overflow-y-auto pr-1">
          {fixes.map((f, i) => (
            <li key={`${i}-${f.original}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-raised">
              <span className="label w-14 shrink-0 text-muted">{f.kind === "spacing" ? "띄어쓰기" : "spelling"}</span>
              <span className="min-w-0 flex-1 break-words">
                <Change fix={f} />
              </span>
              <button type="button" onClick={() => onApply([f])} className="press shrink-0 rounded-full px-2 py-1 text-xs text-sage hover:bg-sage-soft">
                Fix
              </button>
              <button type="button" onClick={() => onSkip(i)} className="press shrink-0 rounded-full px-2 py-1 text-xs text-muted hover:text-ink">
                Skip
              </button>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}
