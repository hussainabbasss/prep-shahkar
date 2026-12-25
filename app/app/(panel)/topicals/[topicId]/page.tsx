import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { PracticeSession } from "@/components/student/practice-session";
import { Button } from "@/components/ui/button";
import { getTopicSession } from "@/lib/data";

type Props = { params: Promise<{ topicId: string }>; searchParams: Promise<{ difficulty?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getTopicSession((await params).topicId);
  return { title: s ? `${s.topic.name} practice` : "Topic practice" };
}

export default async function TopicSessionPage({ params, searchParams }: Props) {
  const [{ topicId }, { difficulty }] = await Promise.all([params, searchParams]);
  const session = await getTopicSession(topicId);
  if (!session) notFound();
  const initial = (["easy", "medium", "hard"] as const).find((d) => d === difficulty) ?? "mixed";

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/app/topicals"><ArrowLeft /> Topic practice</Link>
      </Button>
      <div className="flex flex-col gap-1">
        <p className="text-overline uppercase text-muted-foreground">
          {session.topic.subject === "maths" ? "Maths" : "English"} · {session.topic.area}
        </p>
        <h1 className="text-h1-m md:text-h1">{session.topic.name}</h1>
        <p className="max-w-prose text-body text-muted-foreground">{session.topic.description}</p>
      </div>
      <PracticeSession
        key={initial}
        topicId={topicId}
        questions={session.questions}
        passages={session.passages}
        title={session.topic.name}
        initialDifficulty={initial}
      />
    </div>
  );
}
