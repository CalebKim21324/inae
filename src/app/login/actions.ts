"use server"

import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

export type AuthState = { error?: string; notice?: string } | undefined

/** INAE_ALLOWED_EMAILS: comma-separated; when set, only these accounts may sign in. */
function isAllowed(email: string) {
  const allowed = (process.env.INAE_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allowed.length === 0 || allowed.includes(email.toLowerCase())
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!isAllowed(email)) return { error: "This Inae belongs to someone else." }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: "That email and password didn't match." }
  redirect("/")
}

/** First-time only: creates the single account. Turn off sign-ups in Supabase afterwards. */
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!isAllowed(email)) return { error: "This Inae belongs to someone else." }
  if (password.length < 8) return { error: "Use at least 8 characters." }
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) return { error: error.message }
  if (!data.session) return { notice: "Check your email to confirm, then sign in." }
  redirect("/")
}
