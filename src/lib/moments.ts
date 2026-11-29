import type { SupabaseClient } from "@supabase/supabase-js"

import { cleanArt, localArt } from "@/lib/art"
import type { Moment, MomentView } from "@/lib/types"

// Signed URLs are reused until close to expiry. A stable URL lets the browser keep the photo
// in its cache (uploads are marked cacheable for a year) and skips a round trip to Supabase.
// Paths only ever come from rows the signed-in user could read (RLS), and include their user id.
const SIGN_FOR = 7 * 24 * 3600 // seconds
const REUSE_UNTIL = 24 * 3600 * 1000 // re-sign when less than a day is left
const signed = new Map<string, { url: string; expires: number }>()

/** Photos live in a private bucket; sign the ones not already cached, in one request. */
export async function withPhotoUrls(supabase: SupabaseClient, moments: Moment[], firstOnly = false): Promise<MomentView[]> {
  const paths = moments.flatMap((m) => (firstOnly ? m.photo_paths.slice(0, 1) : m.photo_paths))
  const now = Date.now()
  const missing = paths.filter((p) => (signed.get(p)?.expires ?? 0) - now < REUSE_UNTIL)
  if (missing.length) {
    const { data } = await supabase.storage.from("moments").createSignedUrls(missing, SIGN_FOR)
    for (const d of data ?? []) if (d.path && d.signedUrl) signed.set(d.path, { url: d.signedUrl, expires: now + SIGN_FOR * 1000 })
  }
  const urls = new Map(paths.filter((p) => signed.has(p)).map((p) => [p, signed.get(p)!.url]))
  return moments.map((m) => {
    const photos = (firstOnly ? m.photo_paths.slice(0, 1) : m.photo_paths).filter((p) => urls.has(p)).map((p) => ({ path: p, url: urls.get(p)! }))
    return {
      id: m.id,
      moment_date: m.moment_date,
      caption: m.caption,
      photos,
      art: photos.length ? null : (cleanArt(m.art) ?? localArt(m.caption, m.moment_date)),
    }
  })
}
