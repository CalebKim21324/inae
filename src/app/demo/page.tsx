import type { Metadata } from "next"

import Flow from "@/components/flow/flow"
import { loadDemo } from "@/lib/demo"
import { nowProps } from "@/lib/home"

export const metadata: Metadata = {
  title: "Demo",
  description: "Inae with sample data: a living sky, your goals, your week, and a river of memories.",
}
export const dynamic = "force-dynamic"

/** The real Today page, filled with a made-up life, so anyone can see Inae without signing in. */
export default async function Demo() {
  const home = await loadDemo()
  return <Flow home={home} {...nowProps()} />
}
