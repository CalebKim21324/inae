"use client"

import { useFormStatus } from "react-dom"
import { LoaderCircle } from "lucide-react"

/** A form submit button that reacts the moment it's pressed (spinner while the server works). */
export default function PendingButton({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} aria-busy={pending} className={`${className} disabled:cursor-wait`}>
      {children}
      {pending && <LoaderCircle className="h-4 w-4 animate-spin" />}
    </button>
  )
}
