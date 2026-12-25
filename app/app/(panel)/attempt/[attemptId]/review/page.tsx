import { ArrowLeft, BookOpenText, Clock, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { AnswerOption, type OptionState } from "@/components/product/answer-option";
import { EmptyState } from "@/components/product/feedback";
import { ExportPdfDialog } from "@/components/product/export-pdf-dialog";
import { MathText } from "@/components/product/math-text";
import { PageHeader } from "@/components/product/page-header";
import { QuestionImage } from "@/components/product/question-image";
import { ReportQuestionDialog } from "@/components/product/report-question-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAttemptResult, getTopics } from "@/lib/data";
import { formatMinutes } from "@/lib/format";
import type { OptionKey, Question } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Review answers" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "correct", label: "Correct" },
  { key: "wrong", label: "Wrong" },
  { key: "skipped", label: "Skipped" },
  { key: "marked", label: "Marked" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

function optionState(q: Question, selected: OptionKey | null, key: OptionKey): OptionState {
  if (key === q.correctOption) return selected === key ? "correct" : "missed";
  if (key === selected) return "wrong";
  return "disabled";
}

/** Review mode (overview §5.5). Server-rendered; filters are links so it works without JavaScript. */
export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ attemptId: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  const [{ attemptId }, { filter: f }] = await Promise.all([params, searchParams]);
  const [r, topics] = await Promise.all([getAttemptResult(attemptId), getTopics()]);
  if (!r) notFound();
  const filter: FilterKey = FILTERS.some((x) => x.key === f) ? (f as FilterKey) : "all";
  const { attempt, test, questions } = r;

  const rows = attempt.answers.map((a, i) => {
    const q = questions[i];
    const status = a.selected === null ? "skipped" : a.selected === q.correctOption ? "correct" : "wrong";
    return { a, q, i, status };
  });
  const count = (k: FilterKey) => (k === "all" ? rows.length : k === "marked" ? rows.filter((x) => x.a.marked).length : rows.filter((x) => x.status === k).length);
  const visible = rows.filter((x) => filter === "all" || (filter === "marked" ? x.a.marked : x.status === filter));
  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? "";

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href={`/app/attempt/${attempt.id}/result`}><ArrowLeft /> Back to result</Link>
      </Button>
      <PageHeader
        eyebrow={`Attempt ${attempt.attemptNumber} · ${attempt.scoreTotal} / ${attempt.maxTotal}`}
        title={`Review: ${test.name}`}
        actions={<ExportPdfDialog attemptId={attempt.id} counts={{ wrong: count("wrong"), skipped: count("skipped"), marked: count("marked"), correct: count("correct") }} />}
      />

      {/* Filter tabs */}
      <nav aria-label="Filter questions" className="sticky top-14 z-10 -mx-4 overflow-x-auto border-b bg-background/95 px-4 backdrop-blur md:top-16 md:mx-0 md:px-0">
        <ul className="flex gap-1">
          {FILTERS.map((x) => {
            const active = x.key === filter;
            return (
              <li key={x.key}>
                <Link
                  href={x.key === "all" ? "?" : `?filter=${x.key}`}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-12 items-center gap-2 px-3 text-body-sm font-semibold whitespace-nowrap",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {x.label}
                  <span className="tabular rounded-full bg-muted px-2 py-0.5 text-caption">{count(x.key)}</span>
                  {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary dark:bg-navy-300" aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {visible.length === 0 ? (
        <EmptyState icon={Flag} title="Nothing here" description="No questions match this filter." action={<Button asChild variant="secondary"><Link href="?">Show all</Link></Button>} />
      ) : (
        <ol className="flex flex-col gap-4">
          {visible.map(({ a, q, i, status }) => {
            const passage = q.passageId ? r.passages.find((p) => p.id === q.passageId) : undefined;
            return (
              <li key={q.id + i} id={`q-${i + 1}`} className="scroll-mt-32">
                <article className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:p-6" aria-labelledby={`q-${i + 1}-title`}>
                  <header className="flex flex-wrap items-center gap-2">
                    <h2 id={`q-${i + 1}-title`} className="text-body-sm font-bold">Question {i + 1}</h2>
                    <span className="text-caption text-muted-foreground">· {topicName(q.topicId)}</span>
                    <span className="ml-auto flex items-center gap-2">
                      {a.marked && <Badge tone="warning" size="sm">Marked</Badge>}
                      {status === "correct" && <Badge tone="success" size="sm">Correct</Badge>}
                      {status === "wrong" && <Badge tone="danger" size="sm">Wrong</Badge>}
                      {status === "skipped" && <Badge tone="neutral" size="sm">Skipped</Badge>}
                      <span className="tabular flex items-center gap-1 text-caption text-muted-foreground">
                        <Clock className="size-3.5" aria-hidden /> {formatMinutes(a.timeSpentSeconds)}
                      </span>
                    </span>
                  </header>

                  {passage && (
                    <details className="rounded-md border bg-background">
                      <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-body-sm font-semibold">
                        <BookOpenText className="size-4 text-muted-foreground" aria-hidden /> Passage: {passage.title}
                      </summary>
                      <div className="flex max-w-[68ch] flex-col gap-3 border-t px-4 py-3 text-body-sm">
                        {passage.text.split("\n\n").map((p, k) => <p key={k}>{p}</p>)}
                      </div>
                    </details>
                  )}

                  <MathText as="div" className="max-w-[68ch] text-question-m md:text-question">{q.stem}</MathText>
                  <QuestionImage src={q.stemImage} />
                  <div role="radiogroup" aria-label={`Options for question ${i + 1}`} aria-readonly className="flex flex-col gap-2.5">
                    {q.options.map((o) => (
                      <AnswerOption key={o.key} letter={o.key} text={o.text} state={optionState(q, a.selected, o.key)} readOnly />
                    ))}
                  </div>
                  {status === "skipped" && (
                    <p className="text-body-sm text-muted-foreground">You skipped this one. The correct answer is <strong className="text-foreground">{q.correctOption}</strong>.</p>
                  )}

                  <div className="flex flex-col gap-2 rounded-md bg-muted p-4">
                    <p className="text-overline uppercase text-muted-foreground">Explanation</p>
                    <MathText as="div" className="max-w-[68ch] text-body">{q.explanation}</MathText>
                    <QuestionImage src={q.explanationImage} alt="Figure for the explanation" />
                  </div>
                  <div className="flex justify-end">
                    <ReportQuestionDialog questionNumber={i + 1} questionId={q.id} attemptId={attempt.id} />
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
