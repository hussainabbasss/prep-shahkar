import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ rows = 8, stats = 0, toolbar = true }: { rows?: number; stats?: number; toolbar?: boolean }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-56 rounded-md" />
        <Skeleton className="h-5 w-96 max-w-full rounded-md" />
      </div>
      {stats > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: stats }, (_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)}
        </div>
      )}
      {toolbar && (
        <div className="flex gap-3">
          <Skeleton className="h-11 w-72 rounded-md" />
          <Skeleton className="h-11 w-44 rounded-md" />
        </div>
      )}
      <div className="flex flex-col overflow-hidden rounded-lg border bg-card">
        <Skeleton className="h-10 rounded-none" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-13 items-center gap-4 border-t px-4">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-4 flex-1 rounded-md" />
            <Skeleton className="h-4 w-20 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
