import { Skeleton } from "@/components/ui/skeleton";

/** Skeletons match the real layout (styling.md R13). */
export function HeaderSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-3 w-24 bg-muted" />
      <Skeleton className="h-9 w-64 bg-muted" />
      <Skeleton className="h-4 w-80 max-w-full bg-muted" />
    </div>
  );
}

export function CardGridSkeleton({ count = 6, className = "h-40" }: { count?: number; className?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`${className} rounded-lg bg-muted`} />
      ))}
    </div>
  );
}

export function PageSkeleton({ cards = 6, stats = false, chart = false }: { cards?: number; stats?: boolean; chart?: boolean }) {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Loading">
      <HeaderSkeleton />
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg bg-muted" />
          ))}
        </div>
      )}
      {chart && <Skeleton className="h-72 rounded-lg bg-muted" aria-hidden />}
      {cards > 0 && <CardGridSkeleton count={cards} />}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
