/**
 * Instant placeholder for admin pages while their server data streams in.
 * Shaped like the real pages (title, stat cards, list) so the swap doesn't jump.
 */
export function AdminPageSkeleton({ cards = 4, rows = 6 }: { cards?: number; rows?: number }) {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading…</span>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-56 rounded-xl bg-muted" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-muted/70" />
        </div>
        <div className="h-11 w-40 rounded-full bg-muted/70" />
      </div>

      {cards > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="flex h-[132px] flex-col gap-4 rounded-3xl border border-border/40 bg-card p-5 shadow-ios">
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-24 rounded-md bg-muted" />
                <div className="size-9 rounded-xl bg-muted" />
              </div>
              <div className="h-7 w-20 rounded-lg bg-muted" />
            </div>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-border/40 bg-card shadow-ios">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border/40 px-5 py-4 last:border-0">
            <div className="size-9 shrink-0 rounded-full bg-muted" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-3.5 w-1/3 rounded-md bg-muted" />
              <div className="h-3 w-1/2 rounded-md bg-muted/70" />
            </div>
            <div className="h-4 w-16 rounded-md bg-muted" />
          </div>
        ))}
      </div>
    </div>
  )
}
