"use client";

import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, CircleX, Lightbulb, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { toast } from "sonner";

import { DifficultyDots } from "@/components/product/badges";
import { AnswerOption, type OptionState } from "@/components/product/answer-option";
import { MathText } from "@/components/product/math-text";
import { QuestionImage } from "@/components/product/question-image";
import { ReportQuestionDialog } from "@/components/product/report-question-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { answerPractice, resetPractice } from "@/lib/actions/student";
import { useAction } from "@/lib/hooks/use-action";
import type { Difficulty, OptionKey, Passage, PracticeAnswer, PracticeQuestion } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./progress-bar";

type Filter = Difficulty | "mixed";

/**
 * Instant-feedback topic practice (overview §5.8). The answer key stays on the server until a question is answered.
 * After an answer is chosen the row shows correct/wrong (icon + label, R6) and the explanation appears.
 */
export function PracticeSession({
  topicId,
  questions,
  passages,
  title,
  showDifficultyFilter = true,
  initialDifficulty = "mixed",
}: {
  topicId: string;
  questions: PracticeQuestion[];
  passages: Passage[];
  title: string;
  showDifficultyFilter?: boolean;
  initialDifficulty?: Filter;
}) {
  const [difficulty, setDifficulty] = useState<Filter>(initialDifficulty);
  const pool = useMemo(
    () => (difficulty === "mixed" ? questions : questions.filter((q) => q.difficulty === difficulty)),
    [questions, difficulty],
  );
  const [answers, setAnswers] = useState<Record<string, PracticeAnswer>>(() => Object.fromEntries(questions.flatMap((q) => (q.answer ? [[q.id, q.answer]] : []))));
  // Carry on from the first question not answered yet.
  const firstOpen = (list: PracticeQuestion[], done: Record<string, unknown>) => Math.max(0, list.findIndex((q) => !done[q.id]));
  const [index, setIndex] = useState(() => firstOpen(pool, answers));
  const [picking, setPicking] = useState<OptionKey | null>(null);
  const shownAt = useRef(Date.now());
  const { pending, run } = useAction();

  const q = pool[index];
  const answer = q ? answers[q.id] : undefined;
  const chosen = answer?.selected;
  const right = answer && answer.selected === answer.correctOption;
  const passage = q?.passageId ? passages.find((p) => p.id === q.passageId) : undefined;
  const answeredInPool = pool.filter((x) => answers[x.id]);
  const correctInPool = answeredInPool.filter((x) => answers[x.id].selected === answers[x.id].correctOption).length;

  const choose = useCallback(
    (key: OptionKey) => {
      if (!q || answers[q.id] || pending) return;
      setPicking(key);
      run(() => answerPractice(q.id, key, (Date.now() - shownAt.current) / 1000), ({ answer: a }) => setAnswers((all) => ({ ...all, [q.id]: a })));
    },
    [q, answers, pending, run],
  );

  const go = useCallback((d: number) => { setPicking(null); setIndex((i) => Math.max(0, Math.min(pool.length - 1, i + d))); }, [pool.length]);
  useEffect(() => { shownAt.current = Date.now(); }, [q?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [role=dialog], [role=listbox]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (["A", "B", "C", "D"].includes(k)) choose(k as OptionKey);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, go]);

  const stateFor = (key: OptionKey): OptionState => {
    if (!answer) return pending && picking === key ? "selected" : "default";
    if (key === answer.correctOption) return chosen === key ? "correct" : "missed";
    if (key === chosen) return "wrong";
    return "disabled";
  };

  const reset = () => run(() => resetPractice(topicId), () => {
    setAnswers({});
    setPicking(null);
    setIndex(0);
    toast.success("Progress reset");
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Session bar */}
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-body-sm font-semibold">
              {answeredInPool.length} of {pool.length} answered
            </p>
            <p className="tabular text-body-sm text-muted-foreground">
              Score <span className="font-bold text-foreground">{correctInPool}</span> / {answeredInPool.length}
              {answeredInPool.length > 0 && ` · ${Math.round((correctInPool / answeredInPool.length) * 100)}%`}
            </p>
          </div>
          <ProgressBar value={pool.length ? (answeredInPool.length / pool.length) * 100 : 0} label={`${title} progress`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showDifficultyFilter && (
            <div role="radiogroup" aria-label="Difficulty" className="flex rounded-full bg-muted p-1">
              {(["mixed", "easy", "medium", "hard"] as Filter[]).map((f) => (
                <button
                  key={f}
                  role="radio"
                  aria-checked={difficulty === f}
                  onClick={() => {
                    setDifficulty(f);
                    setPicking(null);
                    setIndex(firstOpen(f === "mixed" ? questions : questions.filter((x) => x.difficulty === f), answers));
                  }}
                  className={cn(
                    "h-8 rounded-full px-3 text-caption font-semibold capitalize transition-colors",
                    difficulty === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          <ResetDialog onConfirm={reset} title={title} />
        </div>
      </div>

      {!q ? (
        <div className="rounded-lg border border-dashed bg-card px-6 py-12 text-center">
          <p className="text-h4">No {difficulty === "mixed" ? "" : `${difficulty} `}questions in this topic yet</p>
          <p className="text-body-sm text-muted-foreground">{difficulty === "mixed" ? "New questions are added regularly." : "Try another difficulty, or Mixed."}</p>
        </div>
      ) : (
        <div className={cn("grid gap-6", passage && "xl:grid-cols-2")}>
          {passage && (
            <details open className="group rounded-lg border bg-card xl:sticky xl:top-24 xl:max-h-[calc(100dvh-8rem)] xl:overflow-y-auto">
              <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-body-sm font-semibold md:p-6 xl:pointer-events-none">
                <BookOpen className="size-5 text-muted-foreground" aria-hidden />
                Passage: {passage.title}
              </summary>
              <div className="flex max-w-prose flex-col gap-4 px-4 pb-6 text-passage-m md:px-6 md:text-passage">
                {passage.text.split("\n\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </details>
          )}

          <article className="flex flex-col gap-5 rounded-lg border bg-card p-4 md:p-6" aria-labelledby="q-stem">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="tabular text-overline uppercase text-muted-foreground">
                Question {index + 1} of {pool.length}
              </p>
              <DifficultyDots level={q.difficulty} />
            </div>
            <MathText as="p" className="max-w-prose text-question-m md:text-question" >
              {q.stem}
            </MathText>
            <QuestionImage src={q.stemImage} />
            <span id="q-stem" className="sr-only">Question {index + 1}</span>

            <div role="radiogroup" aria-label="Options" className="flex flex-col gap-3">
              {q.options.map((o) => (
                <AnswerOption key={o.key} letter={o.key} text={o.text} state={stateFor(o.key)} readOnly={!!chosen || pending} onSelect={() => choose(o.key)} />
              ))}
            </div>

            <div aria-live="polite">
              {answer && (
                <div
                  className={cn(
                    "flex flex-col gap-2 rounded-md border-l-4 p-4",
                    right ? "border-success bg-success-soft" : "border-danger bg-danger-soft",
                  )}
                >
                  <p className={cn("flex items-center gap-2 text-body-sm font-bold", right ? "text-success" : "text-danger")}>
                    {right ? <CircleCheck className="size-5" aria-hidden /> : <CircleX className="size-5" aria-hidden />}
                    {right ? "Correct" : `Not quite. The answer is ${answer.correctOption}.`}
                  </p>
                  <div className="flex gap-2 text-body text-foreground">
                    <Lightbulb className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <MathText as="p" className="max-w-prose">{answer.explanation}</MathText>
                  </div>
                  <QuestionImage src={answer.explanationImage} alt="Figure for the explanation" />
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <ReportQuestionDialog questionNumber={index + 1} questionId={q.id} />
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => go(-1)} disabled={index === 0} className="flex-1 sm:flex-none">
                  <ArrowLeft /> Previous
                </Button>
                <Button onClick={() => go(1)} disabled={index === pool.length - 1} className="flex-1 sm:flex-none">
                  Next <ArrowRight />
                </Button>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}

function ResetDialog({ onConfirm, title }: { onConfirm: () => void; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm"><RotateCcw /> Reset progress</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Reset progress in &ldquo;{title}&rdquo;?</DialogTitle>
          <DialogDescription>Your answers in this topic will be cleared so you can practise it from the start. Mock results aren&apos;t affected.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>Keep progress</Button>
          <Button variant="destructive" onClick={() => { onConfirm(); setOpen(false); }}>Reset progress</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
