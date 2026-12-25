import type { Metadata } from "next";

import { AuditLogTable } from "@/components/admin/audit-log-table";
import { PageHeader } from "@/components/product/page-header";
import { listAuditLog } from "@/lib/data";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditLogPage() {
  const entries = await listAuditLog();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit log" description="Every admin action: who did what, when, and what changed." />
      <AuditLogTable entries={entries} />
    </div>
  );
}
