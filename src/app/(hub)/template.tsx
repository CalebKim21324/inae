"use client"

import { motion } from "motion/react"

import { EASE } from "@/components/motion"

/** Every navigation fades the new page in (opacity only, so fixed overlays stay put). */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: EASE }}>
      {children}
    </motion.div>
  )
}
