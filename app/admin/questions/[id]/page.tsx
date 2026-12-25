import { ArrowLeft, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { QuestionStatusBadge } from "@/components/admin/question-bank";
import { QuestionEditor } from "@/components/admin/question-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getQuestionAdmin } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await getQuestionAdmin((await params).id);
  return { title: d ? `Edit ${d.question.code}` : "Question" };
}

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const d = await getQuestionAdmin((await params).id);
  if (!d) notFound();
  const q = d.question;
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start"><Link href="/admin/questions"><ArrowLeft /> Question bank</Link></Button>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1-m md:text-h1">Edit {q.code}</h1>
          <QuestionStatusBadge status={q.status} />
          {q.openFlags > 0 && (
            <Badge tone="warning"><Flag aria-hidden /> {q.openFlags} open report{q.openFlags === 1 ? "" : "s"}</Badge>
          )}
        </div>
        <p className="tabular text-body text-muted-foreground">
          Version {q.version} · {q.timesAnswered ? `answered ${q.timesAnswered} times · ${q.percentCorrect}% correct` : "not answered yet"}
        </p>
      </div>
      <QuestionEditor key={q.id} question={q} topics={d.topics} passages={d.passages} versions={d.versions} />
    </div>
  );
}
