import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"

import { SUPABASE_KEY, SUPABASE_URL } from "./config"

/** Supabase client for server components, server actions, and route handlers. */
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a server component (read-only cookies); the middleware refreshes the session instead.
        }
      },
    },
  })
}
