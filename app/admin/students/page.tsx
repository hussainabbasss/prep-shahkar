import type { Metadata } from "next";

import { RemindUnpaid } from "@/components/admin/remind-unpaid";
import { StudentsTable } from "@/components/admin/students-table";
import { PageHeader } from "@/components/product/page-header";
import { getPrograms, listStudents } from "@/lib/data";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage() {
  const [rows, programs] = await Promise.all([listStudents(), getPrograms()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Students" description="Everyone who has registered, with their status, target and activity." actions={<RemindUnpaid count={rows.filter((r) => r.unpaid).length} />} />
      <StudentsTable rows={rows} programs={programs} />
    </div>
  );
}
