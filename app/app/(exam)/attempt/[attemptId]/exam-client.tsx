"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpenText,
  ChevronDown,
  CloudCheck,
  CloudUpload,
  Eye,
  EyeOff,
  Grid3x3,
  WifiOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { LogoMark } from "@/components/brand/logo";
import { AnswerOption } from "@/components/product/answer-option";
import { MathText } from "@/components/product/math-text";
import type { CellState } from "@/components/product/palette-cell";
import { QuestionImage } from "@/components/product/question-image";
import { QuestionPalette } from "@/components/product/question-palette";
import { ReportQuestionDialog } from "@/components/product/report-question-dialog";
import { Timer } from "@/components/product/timer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { submitAttempt } from "@/lib/actions/student";
import { useAttempt, type SaveState } from "@/lib/hooks/use-attempt";
import type { Attempt, AttemptAnswer, OptionKey, Passage, PublicQuestion, Test } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = { attempt: Attempt; test: Test; questions: PublicQuestion[]; passages: Passage[]; serverTime: string | null };

const KEYS: OptionKey[] = ["A", "B", "C", "D"];

export function ExamClient({ attempt, test, questions, passages, serverTime }: Props) {
  const router = useRouter();
  const resultUrl = `/app/attempt/${attempt.id}/result`;
  const toResult = useCallback(() => router.replace(resultUrl), [router, resultUrl]);
  const { answers, save, update: change, flush } = useAttempt(attempt.id, attempt.answers, toResult);
  const firstUnanswered = Math.max(0, answers.findIndex((a) => a.selected === null && !a.marked));
  const [current, setCurrent] = useState(firstUnanswered);
  const [online, setOnline] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [passageOpen, setPassageOpen] = useState(true);
  const [timerHidden, setTimerHidden] = useState(false);
  const [lowTime, setLowTime] = useState(false);
  const enteredAt = useRef(Date.now());
  const questionTop = useRef<HTMLDivElement>(null);

  // The server owns the deadline. If this device's clock is wrong, shift the countdown to match the server's.
  // Small differences are just the time the page took to load.
  const [clockError] = useState(() => {
    const off = serverTime ? Date.now() - new Date(serverTime).getTime() : 0;
    return Math.abs(off) > 15_000 ? off : 0;
  });
  const deadline = useMemo(() => new Date(attempt.deadlineAt!).getTime() + clockError, [attempt.deadlineAt, clockError]);
  const q = questions[current];
  const a = answers[current];
  const passage = q.passageId ? passages.find((p) => p.id === q.passageId) : undefined;
  const section = test.sections.find((s) => s.key === q.subject)!;
  const mathsCount = test.sections.find((s) => s.key === "maths")?.count ?? 0;
  const isLast = current === questions.length - 1;

  useEffect(() => {
    const change = () => setOnline(navigator.onLine);
    change();
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => { window.removeEventListener("online", change); window.removeEventListener("offline", change); };
  }, []);

  /* -------- low-time check: hidden timer always comes back at 10 min (§9.5) -------- */
  useEffect(() => {
    const check = () => setLowTime(deadline - Date.now() <= 600_000);
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const update = useCallback((index: number, patch: Partial<AttemptAnswer>) => change(index, () => patch), [change]);

  /* -------- time per question -------- */
  const addTime = useCallback(() => {
    const spent = Math.round((Date.now() - enteredAt.current) / 1000);
    if (spent < 1) return;
    enteredAt.current = Date.now();
    change(current, (x) => ({ timeSpentSeconds: Math.min(86_400, x.timeSpentSeconds + spent) }));
  }, [change, current]);

  // Leaving the tab or closing the phone: send what we have now.
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") { addTime(); void flush(); } };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [addTime, flush]);

  const go = useCallback(
    (index: number) => {
      if (index < 0 || index >= questions.length) return;
      addTime();
      setCurrent(index);
      setPaletteOpen(false);
      questionTop.current?.scrollIntoView({ block: "start" });
      questionTop.current?.focus({ preventScroll: true });
    },
    [addTime, questions.length],
  );

  const select = useCallback(
    (key: OptionKey) => update(current, { selected: answers[current].selected === key ? null : key }),
    [answers, current, update],
  );
  const toggleMark = useCallback(() => update(current, { marked: !answers[current].marked }), [answers, current, update]);

  /* -------- keyboard: A–D select, ← → move, M mark (overview §14) -------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || timeUp || paletteOpen) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [role=dialog], [contenteditable=true]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (KEYS.includes(k as OptionKey)) { e.preventDefault(); select(k as OptionKey); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
      else if (k === "M") { e.preventDefault(); toggleMark(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmOpen, timeUp, paletteOpen, select, go, current, toggleMark]);

  const cells: CellState[] = answers.map((x) =>
    x.selected && x.marked ? "answered-marked" : x.selected ? "answered" : x.marked ? "marked" : "unanswered",
  );
  const counts = {
    answered: answers.filter((x) => x.selected).length,
    unanswered: answers.filter((x) => !x.selected).length,
    marked: answers.filter((x) => x.marked).length,
  };
  const sections = test.sections.length > 1
    ? test.sections.map((s, i) => ({ label: s.label, start: i === 0 ? 0 : mathsCount, end: i === 0 ? s.count : questions.length }))
    : undefined;

  const submit = useCallback(async (expired = false) => {
    setSubmitting(true);
    addTime();
    const saved = await flush();
    if (!saved && !expired) {
      setSubmitting(false);
      return void toast.error("Some answers haven't saved yet. Check your connection and submit again.");
    }
    const result = await submitAttempt(attempt.id).catch(() => null);
    if (result?.ok) return router.replace(result.to);
    setSubmitting(false);
    toast.error(result?.message ?? "We couldn't reach the server. Your answers are kept; try again when you're online.");
  }, [addTime, flush, attempt.id, router]);
  const submitNow = useRef(submit);
  useEffect(() => { submitNow.current = submit; }, [submit]);

  // The countdown can fire more than once when the timer is hidden and shown, so only the first counts.
  const expired = useRef(false);
  const onExpire = useCallback(() => {
    if (expired.current) return;
    expired.current = true;
    setConfirmOpen(false);
    setPaletteOpen(false);
    setTimeUp(true);
    void submitNow.current(true);
  }, []);

  const timerVisible = !timerHidden || lowTime;

  const palette = (
    <QuestionPalette cells={cells} current={current} onJump={go} sections={sections} />
  );

  const questionCard = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-overline uppercase text-muted-foreground">
          Question {current + 1} of {questions.length} · {section.label}
        </p>
        <MathText as="div" className="max-w-[68ch] text-question-m md:text-question">{q.stem}</MathText>
        <QuestionImage src={q.stemImage} />
      </div>

      <div role="radiogroup" aria-label={`Options for question ${current + 1}`} className="flex flex-col gap-3">
        {q.options.map((o) => (
          <AnswerOption
            key={o.key}
            letter={o.key}
            text={o.text}
            state={a.selected === o.key ? "selected" : "default"}
            onSelect={() => select(o.key)}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {a.selected ? `Option ${a.selected} selected.` : "No option selected."}
        {a.marked ? " Marked for review." : ""}
      </p>

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <button
          type="button"
          onClick={toggleMark}
          aria-pressed={a.marked}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-body-sm font-semibold transition-colors",
            a.marked ? "border-amber-400 bg-warning-soft text-foreground" : "border-input bg-card hover:bg-muted",
          )}
        >
          <Bookmark className={cn("size-4", a.marked ? "fill-amber-400 stroke-amber-600" : "text-muted-foreground")} aria-hidden />
          {a.marked ? "Marked for review" : "Mark for review"}
        </button>
        <ReportQuestionDialog questionNumber={current + 1} questionId={q.id} attemptId={attempt.id} />
        <div className="ml-auto hidden gap-3 lg:flex">
          <Button variant="secondary" onClick={() => go(current - 1)} disabled={current === 0}>
            <ArrowLeft /> Previous
          </Button>
          {isLast ? (
            <Button onClick={() => setConfirmOpen(true)}>Review &amp; submit</Button>
          ) : (
            <Button onClick={() => go(current + 1)}>Next <ArrowRight /></Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {/* Header (callout 1) */}
      <header className="sticky top-0 z-20 border-b bg-card">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 md:h-16 md:px-6">
          <LogoMark size={30} />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-body-sm font-bold md:text-body">{test.name}</h1>
            <p className="truncate text-caption text-muted-foreground">Section: {section.label}</p>
          </div>
          <SaveIndicator state={save} />
          <div className="flex items-center gap-1">
            {timerVisible ? (
              <Timer deadline={deadline} onExpire={onExpire} compact />
            ) : (
              <>
                <div className="sr-only"><Timer deadline={deadline} onExpire={onExpire} /></div>
                <Button variant="ghost" size="sm" aria-label="Show timer" onClick={() => setTimerHidden(false)}>
                  <Eye /> <span className="hidden sm:inline">Show timer</span>
                </Button>
              </>
            )}
            {timerVisible && !lowTime && (
              <Button variant="ghost" size="icon-sm" aria-label="Hide timer" title="Hide the timer until the last 10 minutes" onClick={() => setTimerHidden(true)}>
                <EyeOff />
              </Button>
            )}
          </div>
          <Button size="sm" onClick={() => setConfirmOpen(true)} tabIndex={0} className="md:h-10 md:px-4">
            Submit
          </Button>
        </div>
        {!online && (
          <div role="status" className="flex items-center justify-center gap-2 border-t bg-warning-soft px-4 py-2 text-body-sm text-foreground">
            <WifiOff className="size-4 shrink-0 text-warning" aria-hidden />
            You&apos;re offline. Your answers are kept on this device and will save when you reconnect.
          </div>
        )}
      </header>

      {/* Body */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-4 pb-32 md:px-6 md:pt-6 lg:pb-10">
        <div className={cn("grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]", passage && "xl:grid-cols-2")}>
          {/* Passage: own column on xl, collapsible panel above the question below xl */}
          {passage && (
            <section aria-label={`Passage: ${passage.title}`} className="lg:col-start-1 xl:sticky xl:top-24 xl:row-start-1 xl:max-h-[calc(100dvh-8rem)] xl:overflow-y-auto">
              <div className="rounded-lg border bg-card">
                <button
                  type="button"
                  onClick={() => setPassageOpen((o) => !o)}
                  aria-expanded={passageOpen}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left xl:pointer-events-none md:px-6"
                >
                  <BookOpenText className="size-5 text-muted-foreground" aria-hidden />
                  <span className="flex-1">
                    <span className="block text-overline uppercase text-muted-foreground">Read the passage</span>
                    <span className="block text-body font-semibold">{passage.title}</span>
                  </span>
                  <ChevronDown className={cn("size-5 text-muted-foreground transition-transform xl:hidden", passageOpen && "rotate-180")} aria-hidden />
                </button>
                <div className={cn("border-t px-4 py-4 md:px-6", !passageOpen && "hidden xl:block")}>
                  <div className="flex max-w-[68ch] flex-col gap-4 text-passage-m md:text-passage">
                    {passage.text.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Question (callouts 2–5) */}
          <section
            ref={questionTop}
            tabIndex={-1}
            aria-label={`Question ${current + 1}`}
            className={cn("scroll-mt-24 rounded-lg border bg-card p-4 outline-none md:p-6 lg:col-start-1", passage && "xl:col-start-2 xl:row-start-1")}
          >
            {questionCard}
          </section>

          {/* Palette (callouts 6–7): right column on lg, unless a passage takes the space on xl */}
          {!passage ? (
            <aside aria-label="Question palette" className="hidden lg:col-start-2 lg:row-start-1 lg:block">
              <div className="sticky top-24 rounded-lg border bg-card p-4">
                <h2 className="mb-3 text-h4">Questions</h2>
                {palette}
              </div>
            </aside>
          ) : (
            <aside aria-label="Question palette" className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block xl:hidden">
              <div className="sticky top-24 rounded-lg border bg-card p-4">
                <h2 className="mb-3 text-h4">Questions</h2>
                {palette}
              </div>
            </aside>
          )}
        </div>

        {passage && (
          <div className="mt-4 hidden justify-end xl:flex">
            <Button variant="secondary" onClick={() => setPaletteOpen(true)}>
              <Grid3x3 /> All questions
            </Button>
          </div>
        )}
      </div>

      {/* Mobile bottom bar (callout 8) */}
      <nav aria-label="Question navigation" className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t bg-card lg:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          <Button variant="secondary" size="icon" aria-label="Previous question" onClick={() => go(current - 1)} disabled={current === 0}>
            <ArrowLeft />
          </Button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="tabular flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-muted text-body-sm font-bold"
            aria-label={`Question ${current + 1} of ${questions.length}. Open question palette`}
          >
            <Grid3x3 className="size-4" aria-hidden /> {current + 1} / {questions.length}
          </button>
          {isLast ? (
            <Button onClick={() => setConfirmOpen(true)}>Review</Button>
          ) : (
            <Button size="icon" aria-label="Next question" onClick={() => go(current + 1)}>
              <ArrowRight />
            </Button>
          )}
        </div>
      </nav>

      {/* Palette sheet (mobile, and xl when a passage is shown) */}
      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-xl lg:right-0 lg:left-auto lg:h-full lg:max-h-none lg:w-[360px] lg:rounded-none">
          <SheetHeader><SheetTitle>Questions</SheetTitle></SheetHeader>
          <div className="px-4 pb-6">{palette}</div>
        </SheetContent>
      </Sheet>

      {/* Submit confirmation (§9.8) */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[480px]" onOpenAutoFocus={(e) => { e.preventDefault(); document.getElementById("keep-working")?.focus(); }}>
          <DialogHeader>
            <DialogTitle>Submit {test.name}?</DialogTitle>
            <DialogDescription>
              You can&apos;t change your answers after submitting.{" "}
              {counts.unanswered > 0 && "There's no negative marking, so it's worth answering every question."}
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-3 gap-3">
            {[
              ["Answered", counts.answered, "text-foreground"],
              ["Unanswered", counts.unanswered, counts.unanswered ? "text-danger" : "text-foreground"],
              ["Marked", counts.marked, counts.marked ? "text-warning" : "text-foreground"],
            ].map(([label, n, cls]) => (
              <div key={label as string} className="flex flex-col gap-1 rounded-md bg-muted p-3">
                <dt className="text-caption text-muted-foreground">{label}</dt>
                <dd className={cn("tabular text-h3", cls as string)}>{n}</dd>
              </div>
            ))}
          </dl>
          <DialogFooter>
            <Button id="keep-working" variant="secondary" onClick={() => setConfirmOpen(false)}>Keep working</Button>
            <Button onClick={() => submit()} loading={submitting}>Submit test</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Time's up */}
      <Dialog open={timeUp}>
        <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()} className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Time&apos;s up</DialogTitle>
            <DialogDescription>{submitting ? "Submitting your answers…" : "Your answers are kept. Open your results when you're online."}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => submit(true)} loading={submitting}>See your results</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  const map = {
    saved: { icon: CloudCheck, label: "Saved", cls: "text-muted-foreground" },
    saving: { icon: CloudUpload, label: "Saving…", cls: "text-muted-foreground" },
    offline: { icon: WifiOff, label: "Offline", cls: "text-warning" },
  } as const;
  const { icon: Icon, label, cls } = map[state];
  return (
    <span className={cn("hidden items-center gap-1.5 text-caption sm:inline-flex", cls)} role="status">
      <Icon className="size-4" aria-hidden /> {label}
    </span>
  );
}
