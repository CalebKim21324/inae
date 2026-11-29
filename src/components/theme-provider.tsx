"use client"

import { MotionConfig } from "motion/react"
import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from "next-themes"

/** Theme + motion settings for the whole app (animations respect "reduce motion"). */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextThemesProvider>
  )
}
