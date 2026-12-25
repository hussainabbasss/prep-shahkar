import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { QuestionEditor } from "@/components/admin/question-editor";
import { PageHeader } from "@/components/product/page-header";
import { Button } from "@/components/ui/button";
import { getPassages, getTopics } from "@/lib/data";

export const metadata: Metadata = { title: "New question" };

export default async function NewQuestionPage() {
  const [topics, passages] = await Promise.all([getTopics(), getPassages()]);
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start"><Link href="/admin/questions"><ArrowLeft /> Question bank</Link></Button>
      <PageHeader title="New question" description="Write it, check the live preview, then save as draft or publish." />
      <QuestionEditor topics={topics} passages={passages} />
    </div>
  );
}
