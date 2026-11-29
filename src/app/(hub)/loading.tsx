/**
 * Shown the instant you navigate, while the page loads on the server.
 * (In production, links prefetch up to this point, so it appears with no delay at all.)
 */
export default function Loading() {
  const bar = "rounded-full bg-line/70 animate-pulse"
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className={`${bar} h-2.5 w-28`} />
        <div className={`${bar} mt-4 h-9 w-64`} />
      </div>
      <div className="card space-y-3 p-6">
        <div className={`${bar} h-2.5 w-24`} />
        <div className={`${bar} h-5 w-3/4`} />
        <div className={`${bar} h-5 w-1/2`} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-3 p-6">
            <div className={`${bar} h-2.5 w-20`} />
            <div className={`${bar} h-4 w-full`} />
            <div className={`${bar} h-4 w-2/3`} />
          </div>
        ))}
      </div>
    </div>
  )
}
