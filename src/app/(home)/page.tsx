import Flow from "@/components/flow/flow"
import { loadHome, nowProps } from "@/lib/home"

export const dynamic = "force-dynamic"

/** Today: the sky at this minute, then a river through your day and on into everything you've kept. */
export default async function Today() {
  const home = await loadHome()
  return <Flow home={home} {...nowProps()} />
}
