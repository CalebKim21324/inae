import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Lets a production build run alongside the dev server (NEXT_DIST_DIR=.next-build npm run build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    // Pages you just visited reopen instantly from the client cache (edits still refresh them).
    staleTimes: { dynamic: 30, static: 300 },
  },
}

export default nextConfig
