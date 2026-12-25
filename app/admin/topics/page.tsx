import type { Metadata } from "next";

import { TopicsManager } from "@/components/admin/topics-manager";
import { PageHeader } from "@/components/product/page-header";
import { listTopicsAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Topics" };

export default async function TopicsPage() {
  const rows = await listTopicsAdmin();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Topics" description="Subjects, areas and topics, in the order students see them." />
      <TopicsManager rows={rows} />
    </div>
  );
}
