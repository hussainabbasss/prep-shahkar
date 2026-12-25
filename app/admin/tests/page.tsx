import { ClipboardList, Plus, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "@/components/admin/table";
import { EmptyState } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listTestsAdmin } from "@/lib/data";
import { formatDate, formatMinutes } from "@/lib/format";
import type { Test } from "@/lib/types";

export const metadata: Metadata = { title: "Tests" };

const typeLabel: Record<Test["type"], string> = { mock: "Mock exam", topical: "Topic set", speed: "Speed drill" };

function StatusCell({ test }: { test: Test }) {
  const upcoming = test.visibleFrom && new Date(test.visibleFrom) > new Date();
  if (test.status === "draft") return <Badge tone="neutral" size="sm">Draft</Badge>;
  if (upcoming) return <Badge tone="info" size="sm">Opens {formatDate(test.visibleFrom)}</Badge>;
  return <Badge tone="success" size="sm">Published</Badge>;
}

export default async function TestsPage() {
  const rows = await listTestsAdmin();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tests"
        description="Mock exams and speed drills. Retakes are always unlimited."
        actions={<Button asChild><Link href="/admin/tests/new"><Plus /> New test</Link></Button>}
      />
      {rows.length === 0 && <EmptyState icon={ClipboardList} title="No tests yet" description="Add questions to the bank first, then build your first mock." />}
      <AdminTable label="Tests" className={rows.length === 0 ? "md:hidden" : undefined}>
        <THead>
          <tr>
            <Th>Name</Th>
            <Th>Type</Th>
            <Th numeric>Questions</Th>
            <Th numeric>Duration</Th>
            <Th numeric>Marking</Th>
            <Th numeric>Attempts</Th>
            <Th>Status</Th>
            <Th>Checks</Th>
          </tr>
        </THead>
        <tbody>
          {rows.map(({ test: t, attempts, warnings }) => (
            <Tr key={t.id}>
              <Td><Link href={`/admin/tests/${t.id}`} className="font-semibold hover:underline">{t.name}</Link></Td>
              <Td>{typeLabel[t.type]}</Td>
              <Td numeric>{t.questionIds.length}</Td>
              <Td numeric>{t.durationSeconds ? formatMinutes(t.durationSeconds) : "Untimed"}</Td>
              <Td numeric>+{t.marksCorrect} / {t.marksWrong} / {t.marksSkipped}</Td>
              <Td numeric>{attempts}</Td>
              <Td><StatusCell test={t} /></Td>
              <Td>
                {warnings > 0 ? (
                  <Badge tone="warning" size="sm"><TriangleAlert aria-hidden /> {warnings} to check</Badge>
                ) : (
                  <span className="text-caption text-muted-foreground">None</span>
                )}
              </Td>
            </Tr>
          ))}
        </tbody>
      </AdminTable>
      <MobileList>
        {rows.map(({ test: t, warnings }) => (
          <MobileCard key={t.id}>
            <div className="flex items-center justify-between gap-2">
              <Link href={`/admin/tests/${t.id}`} className="flex items-center gap-2 font-semibold"><ClipboardList className="size-4" aria-hidden /> {t.name}</Link>
              <StatusCell test={t} />
            </div>
            <p className="tabular text-body-sm text-muted-foreground">
              {typeLabel[t.type]} · {t.questionIds.length} questions · {t.durationSeconds ? formatMinutes(t.durationSeconds) : "Untimed"}
            </p>
            {warnings > 0 && <Badge tone="warning" size="sm" className="self-start"><TriangleAlert aria-hidden /> {warnings} to check</Badge>}
          </MobileCard>
        ))}
      </MobileList>
    </div>
  );
}
