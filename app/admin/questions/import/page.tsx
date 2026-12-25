import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { ImportFlow } from "@/components/admin/import-flow";
import { PageHeader } from "@/components/product/page-header";
import { Button } from "@/components/ui/button";
import { getTopics, listImportBatches, listQuestionsAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Bulk upload" };

export default async function ImportPage() {
  const [batches, topics, bank] = await Promise.all([listImportBatches(), getTopics(), listQuestionsAdmin()]);
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start"><Link href="/admin/questions"><ArrowLeft /> Question bank</Link></Button>
      <PageHeader title="Bulk upload" description="Add many questions at once from Excel or CSV. Every row is checked before anything is imported." />
      <ImportFlow batches={batches} topics={topics} existing={bank.map(({ question: q }) => ({ code: q.code, stem: q.stem }))} />
    </div>
  );
}
