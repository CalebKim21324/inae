import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config"

export const dynamic = "force-dynamic"

/**
 * Daily ping from Vercel Cron (see vercel.json) so the free Supabase project
 * never sees a week of silence and pauses. It runs one tiny query as an
 * anonymous visitor: row-level security returns nothing, but the database
 * still counts it as activity.
 */
export async function GET(request: Request) {
  // Vercel sends `Authorization: Bearer $CRON_SECRET` when that variable is set.
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/moments?select=id&limit=1`, {
    headers: { apikey: SUPABASE_KEY },
    cache: "no-store",
  })

  return Response.json({ ok: res.ok, status: res.status, at: new Date().toISOString() }, { status: res.ok ? 200 : 502 })
}
