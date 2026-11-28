import { isSupabaseConfigured } from "@/lib/supabase/config"

/** Shown until Supabase is connected (the middleware routes everything here). */
export default function SetupPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <p className="font-serif text-5xl text-ink">Inae</p>
      <p className="mt-1 text-sm text-muted">인애 · almost ready</p>

      {isSupabaseConfigured ? (
        <p className="mt-10 text-ink-soft">Supabase is connected. Restart the dev server, then open the app.</p>
      ) : (
        <ol className="mt-10 space-y-4 text-ink-soft">
          <li>
            <span className="font-medium text-ink">1.</span> Create a free project at supabase.com.
          </li>
          <li>
            <span className="font-medium text-ink">2.</span> In its SQL Editor, run <code className="rounded bg-rose-soft px-1.5 py-0.5 text-sm">supabase/migrations/0001_init.sql</code>.
          </li>
          <li>
            <span className="font-medium text-ink">3.</span> Copy <code className="rounded bg-rose-soft px-1.5 py-0.5 text-sm">.env.example</code> to{" "}
            <code className="rounded bg-rose-soft px-1.5 py-0.5 text-sm">.env.local</code> and fill in the project URL and publishable key
            (Project Settings → API).
          </li>
          <li>
            <span className="font-medium text-ink">4.</span> Restart <code className="rounded bg-rose-soft px-1.5 py-0.5 text-sm">npm run dev</code>.
          </li>
        </ol>
      )}
    </main>
  )
}
