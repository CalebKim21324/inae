import { createBrowserClient } from "@supabase/ssr"

import { SUPABASE_KEY, SUPABASE_URL } from "./config"

/** Supabase client for client components (used for photo uploads later). */
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY)
}
