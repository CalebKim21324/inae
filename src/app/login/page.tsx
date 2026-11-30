"use client"

import { Suspense, useActionState, useState } from "react"
import { useSearchParams } from "next/navigation"

import Logo from "@/components/logo"
import { createClient } from "@/lib/supabase/client"
import { signIn, signUp, type AuthState } from "./actions"

const ERRORS: Record<string, string> = {
  not_allowed: "This Inae belongs to someone else.",
  sign_in_failed: "Google sign-in didn't finish. Try again.",
  missing_code: "Google sign-in didn't finish. Try again.",
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  )
}

function LoginForm() {
  const params = useSearchParams()
  const [showEmail, setShowEmail] = useState(false)
  const [mode, setMode] = useState<"in" | "up">("in")
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "in" ? signIn : signUp, undefined)
  const [googlePending, setGooglePending] = useState(false)
  const urlError = ERRORS[params.get("error") ?? ""]

  const google = async () => {
    setGooglePending(true)
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) setGooglePending(false)
  }

  const input =
    "w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none placeholder:text-muted focus:border-rose"

  return (
    <div className="rise w-full max-w-sm">
      <Logo size={30} className="mb-5" />
      <p className="font-serif text-5xl text-ink">Inae</p>
      <p className="mt-1 text-sm text-muted">인애 · a quiet place to keep your days</p>

      <button
        type="button"
        onClick={google}
        disabled={googlePending}
        className="mt-10 flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface py-3 text-sm font-medium text-ink transition-colors hover:border-rose/50 disabled:opacity-60"
      >
        <GoogleIcon />
        {googlePending ? "Opening Google…" : "Continue with Google"}
      </button>
      {urlError && <p className="mt-3 text-sm text-rose">{urlError}</p>}

      {!showEmail ? (
        <button
          type="button"
          onClick={() => setShowEmail(true)}
          className="mt-6 text-xs text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Use email instead
        </button>
      ) : (
        <>
          <form action={action} className="mt-8 space-y-3 border-t border-line pt-8">
            <input name="email" type="email" required autoComplete="email" placeholder="Email" className={input} />
            <input
              name="password"
              type="password"
              required
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              placeholder="Password"
              className={input}
            />
            {state?.error && <p className="text-sm text-rose">{state.error}</p>}
            {state?.notice && <p className="text-sm text-ink-soft">{state.notice}</p>}
            <button
              disabled={pending}
              className="w-full rounded-xl bg-ink py-3 text-sm font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
            </button>
          </form>
          <button
            type="button"
            onClick={() => setMode(mode === "in" ? "up" : "in")}
            className="mt-4 text-xs text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {mode === "in" ? "First time? Create your account" : "Already have an account? Sign in"}
          </button>
        </>
      )}
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  )
}
