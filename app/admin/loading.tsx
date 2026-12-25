import { PageSkeleton } from "@/components/admin/table-skeleton";

export default function Loading() {
  return <PageSkeleton stats={8} rows={4} toolbar={false} />;
}
