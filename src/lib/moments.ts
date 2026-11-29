import type { SupabaseClient } from "@supabase/supabase-js"

import { cleanArt, localArt } from "@/lib/art"
import type { Moment, MomentView } from "@/lib/types"

/** Photos live in a private bucket; sign them all in one request (valid 1 hour). */
export async function withPhotoUrls(supabase: SupabaseClient, moments: Moment[], firstOnly = false): Promise<MomentView[]> {
  const paths = moments.flatMap((m) => (firstOnly ? m.photo_paths.slice(0, 1) : m.photo_paths))
  const urls = new Map<string, string>()
  if (paths.length) {
    const { data } = await supabase.storage.from("moments").createSignedUrls(paths, 3600)
    for (const d of data ?? []) if (d.path && d.signedUrl) urls.set(d.path, d.signedUrl)
  }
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
