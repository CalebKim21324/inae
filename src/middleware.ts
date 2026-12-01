import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config"

// /demo is a public showcase with made-up data; nothing in it reads or writes the database.
const PUBLIC_PATHS = ["/login", "/setup", "/auth", "/demo"]

/**
 * Keeps the Supabase session fresh on every request and sends signed-out
 * visitors to /login. Before Supabase is connected, everything goes to /setup.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  if (!isSupabaseConfigured) {
    return pathname === "/setup" ? NextResponse.next() : NextResponse.redirect(new URL("/setup", request.url))
  }

  let response = NextResponse.next({ request })
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // Must run before any redirect so refreshed auth cookies are kept.
  // getClaims() verifies the session token locally against the project's public
  // signing key (cached), so most requests skip the ~200ms round trip to Supabase Auth.
  // It only calls Supabase when the token needs refreshing.
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims?.sub ?? null

  if (!user && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }
  if (user && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url))
  }
  return response
}

export const config = {
  // Everything except static files and images.
  matcher: ["/((?!api/keep-alive|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
}
