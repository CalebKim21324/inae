import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Gowun_Batang, Newsreader, Noto_Color_Emoji, Noto_Sans_KR } from "next/font/google"

import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" })
// Korean partners. Hangul is served in small slices, so only the characters on a page are downloaded.
const serifKr = Gowun_Batang({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-serif-kr", preload: false })
const sansKr = Noto_Sans_KR({ subsets: ["latin"], variable: "--font-sans-kr", preload: false })
// One emoji style on every device (cartoon-like), for moment scenes.
const emoji = Noto_Color_Emoji({ weight: "400", subsets: ["emoji"], variable: "--font-emoji", preload: false })

export const metadata: Metadata = {
  title: { default: "Inae", template: "%s · Inae" },
  description: "A quiet place to keep your days.",
  robots: { index: false, follow: false }, // private app: keep it out of search engines
}

export const viewport: Viewport = {
  // Phone keyboards shrink the page instead of covering it, so what you type stays in view.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#121010" },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${newsreader.variable} ${serifKr.variable} ${sansKr.variable} ${emoji.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
