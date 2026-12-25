import { ArrowLeft, Calculator, Clock, FileText, Flag, Keyboard, ListChecks, NotebookPen, Save } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { InlineAlert } from "@/components/product/feedback";
import { Kbd } from "@/components/product/question-palette";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { StartTest } from "@/components/student/start-test";
import { getTest, listMocks } from "@/lib/data";
import { formatDate, formatMinutes } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ testId: string }> }): Promise<Metadata> {
  const test = await getTest((await params).testId);
  return { title: test?.name ?? "Mock exam" };
}

export default async function MockIntroPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = await params;
  const test = await getTest(testId);
  if (!test || test.type !== "mock") notFound();
  const info = (await listMocks()).find((m) => m.test.id === testId);

  const rules = [
    { icon: Clock, title: `${formatMinutes(test.durationSeconds ?? 0)}, one timer`, body: "The clock runs for the whole paper. Move between Maths and English freely." },
    { icon: ListChecks, title: test.sections.map((s) => `${s.count} ${s.label}`).join(" + "), body: `${test.marksCorrect} marks per correct answer. ${test.marksWrong < 0 ? `A wrong answer costs ${Math.abs(test.marksWrong)}.` : "No negative marking, so answer every question."}` },
    { icon: Calculator, title: "No calculator", body: "None is provided, just like the real test." },
    { icon: NotebookPen, title: "Use rough paper", body: "Keep paper and a pen next to you. There's no on-screen scratchpad." },
    { icon: Save, title: "Answers save as you go", body: "If you refresh or lose connection, you'll resume with the right time left." },
    { icon: Flag, title: "Mark and report", body: "Mark questions to come back to. Report any question that looks wrong." },
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/app/mocks"><ArrowLeft /> Mock exams</Link>
      </Button>
      <div className="flex flex-col gap-2">
        <p className="text-overline uppercase text-muted-foreground">Mock exam</p>
        <h1 className="text-h1-m md:text-h1">{test.name}</h1>
        <p className="text-body text-muted-foreground">{test.description}</p>
      </div>

      {info && info.attempts > 0 && (
        <InlineAlert tone="info" title={`This will be attempt ${info.attempts + 1}`}>
          Your best score so far is {info.best}{info.last && ` / ${info.last.maxTotal}`}. You&apos;ll get a comparison with your earlier attempts when you finish.
        </InlineAlert>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {rules.map((r) => (
          <li key={r.title} className="flex gap-3 rounded-lg border bg-card p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
              <r.icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-body font-semibold">{r.title}</p>
              <p className="text-body-sm text-muted-foreground">{r.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <Card className="hidden [@media(hover:hover)]:flex">
        <CardTitle className="flex items-center gap-2"><Keyboard className="size-5" aria-hidden /> Keyboard shortcuts</CardTitle>
        <ul className="grid gap-2 text-body-sm sm:grid-cols-2">
          <li><Kbd>A</Kbd> <Kbd>B</Kbd> <Kbd>C</Kbd> <Kbd>D</Kbd> select an option</li>
          <li><Kbd>←</Kbd> <Kbd>→</Kbd> previous / next question</li>
          <li><Kbd>M</Kbd> mark for review</li>
          <li><Kbd>Esc</Kbd> close the palette or dialogs</li>
        </ul>
      </Card>

      <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <FileText className="size-4" aria-hidden /> {info?.inProgress ? "Your timer is still running." : "The timer starts as soon as you press start."}
        </p>
        {info?.locked ? (
          <p className="text-body-sm font-semibold">Unlocks on {formatDate(test.visibleFrom)}</p>
        ) : info?.inProgress ? (
          <Button asChild size="lg" className="w-full sm:w-auto"><Link href={`/app/attempt/${info.inProgress.id}`}>Resume {test.name}</Link></Button>
        ) : (
          <StartTest testId={test.id} size="lg" className="w-full sm:w-auto">Start {test.name}</StartTest>
        )}
      </div>
    </div>
  );
}
