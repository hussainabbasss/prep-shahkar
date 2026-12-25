import { Skeleton } from "@/components/ui/skeleton";

/** Also lets the page change straight away: without it, the click waits for all 90 questions to load. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading your answers">
      <Skeleton className="h-9 w-36" />
      <Skeleton className="h-12 w-72 max-w-full" />
      <Skeleton className="h-12 w-full" />
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
    </div>
  );
}
