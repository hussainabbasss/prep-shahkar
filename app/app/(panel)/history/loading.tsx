import { HeaderSkeleton } from "@/components/student/page-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Loading">
      <HeaderSkeleton />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-48 rounded-lg bg-muted" />
      ))}
    </div>
  );
}
