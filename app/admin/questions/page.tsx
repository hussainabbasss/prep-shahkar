import type { Metadata } from "next";

import { QuestionBank, QuestionBankActions } from "@/components/admin/question-bank";
import { PageHeader } from "@/components/product/page-header";
import { getTopics, listQuestionsAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Question bank" };

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const [rows, topics] = await Promise.all([listQuestionsAdmin(), getTopics()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Question bank" description="Every question, with how students are doing on it and any open reports." actions={<QuestionBankActions />} />
      <QuestionBank key={topic} rows={rows} topics={topics} initialTopic={topics.some((t) => t.id === topic) ? topic : undefined} />
    </div>
  );
}
