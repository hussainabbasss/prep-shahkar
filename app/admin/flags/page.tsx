import type { Metadata } from "next";

import { FlagsQueue } from "@/components/admin/flags-queue";
import { PageHeader } from "@/components/product/page-header";
import { listFlagsAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Flagged questions" };

export default async function FlagsPage() {
  const groups = await listFlagsAdmin();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Flagged questions" description="Student reports grouped by question, with how everyone answered it." />
      <FlagsQueue groups={groups as Parameters<typeof FlagsQueue>[0]["groups"]} />
    </div>
  );
}
