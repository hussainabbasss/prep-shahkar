import {
  ArrowDownRight,
  ArrowUpRight,
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  RotateCcw,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { BooksCard } from "@/components/books/books-card";
import { ImproveBox } from "@/components/books/improve-box";
import { TrendChart } from "@/components/charts";
import { PredictorBadge } from "@/components/product/badges";
import { ExportPdfDialog } from "@/components/product/export-pdf-dialog";
import { MathText } from "@/components/product/math-text";
import { PageHeader, SectionTitle } from "@/components/product/page-header";
import { DeltaChip } from "@/components/product/stat-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { offerBooks } from "@/lib/books";
import { getAttemptResult, getSettings, listMyOrders } from "@/lib/data";
import { formatDateTime, formatMinutes, pct } from "@/lib/format";
import type { SectionScore } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Result" };

const sectionLabel = { maths: "Maths", english: "English" } as const;

export default async function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const [r, settings, orders] = await Promise.all([getAttemptResult(attemptId), getSettings(), listMyOrders()]);
  if (!r) notFound();
  const { attempt, test, cutoff, prediction, previous, best } = r;
  const answered = attempt.correctCount + attempt.wrongCount;
  const counts = {
    wrong: attempt.wrongCount,
    skipped: attempt.skippedCount,
    marked: attempt.answers.filter((a) => a.marked).length,
    correct: attempt.correctCount,
  };
  const weakest = r.topics.find((t) => t.accuracy < 100);
  const sec = (s: SectionScore[] | undefined, k: string) => s?.find((x) => x.key === k);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={`Attempt ${attempt.attemptNumber} · ${formatDateTime(attempt.submittedAt)}`}
        title={`${test.name} result`}
        actions={
          <>
            <Button asChild><Link href={`/app/attempt/${attempt.id}/review`}>Review answers</Link></Button>
            <ExportPdfDialog attemptId={attempt.id} counts={counts} />
            <Button asChild variant="secondary"><Link href={test.type === "mock" ? `/app/mocks/${test.id}` : "/app/drills"}><RotateCcw /> Retake</Link></Button>
          </>
        }
      />

      {/* Score summary + cut-off */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card>
          <p className="text-overline uppercase text-muted-foreground">Your score</p>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <span className="tabular text-display-m leading-none md:text-display">{attempt.scoreTotal}</span>
            <span className="tabular pb-1 text-h4 text-muted-foreground">/ {attempt.maxTotal}</span>
            {previous && <span className="pb-2"><DeltaChip value={attempt.scoreTotal! - previous.scoreTotal!} /></span>}
          </div>
          <div className="flex flex-col gap-4">
            {attempt.sectionScores.map((s) => (
              <div key={s.key} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-body-sm font-semibold">{sectionLabel[s.key]}</span>
                  <span className="tabular text-body-sm">
                    <span className="font-bold">{s.score}</span> / {s.max}
                    {previous && sec(previous.sectionScores, s.key) && (
                      <span className="ml-2"><DeltaChip value={s.score - sec(previous.sectionScores, s.key)!.score} /></span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${sectionLabel[s.key]}: ${s.score} out of ${s.max}`}>
                  <div className={cn("h-full rounded-full", s.key === "maths" ? "bg-chart-1" : "bg-chart-2")} style={{ width: `${pct(s.score, s.max)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <dl className="grid grid-cols-3 gap-3 border-t pt-4">
            {[
              { label: "Correct", n: attempt.correctCount, icon: CircleCheck, cls: "text-success" },
              { label: "Wrong", n: attempt.wrongCount, icon: CircleX, cls: "text-danger" },
              { label: "Skipped", n: attempt.skippedCount, icon: CircleMinus, cls: "text-muted-foreground" },
            ].map((x) => (
              <div key={x.label} className="flex flex-col gap-1">
                <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
                  <x.icon className={cn("size-4", x.cls)} aria-hidden /> {x.label}
                </dt>
                <dd className="tabular text-h3">{x.n}</dd>
              </div>
            ))}
          </dl>
        </Card>

        {cutoff && prediction ? (
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <p className="text-overline uppercase text-muted-foreground">Against the cut-off</p>
                <h2 className="text-h4">{cutoff.program}</h2>
                <p className="text-caption text-muted-foreground">Round {cutoff.round}, {cutoff.year} cut-off</p>
              </div>
              <PredictorBadge band={prediction.band} />
            </div>
            <table className="w-full text-body-sm">
              <thead>
                <tr className="text-left text-overline uppercase text-muted-foreground">
                  <th className="py-2 font-bold">Section</th>
                  <th className="py-2 text-right font-bold">You</th>
                  <th className="py-2 text-right font-bold">Cut-off</th>
                  <th className="py-2 text-right font-bold">Gap</th>
                </tr>
              </thead>
              <tbody className="tabular divide-y">
                {[
                  ["Maths", sec(attempt.sectionScores, "maths")?.score ?? 0, cutoff.mathsCutoff],
                  ["English", sec(attempt.sectionScores, "english")?.score ?? 0, cutoff.englishCutoff],
                  ["Total", attempt.scoreTotal!, cutoff.totalCutoff],
                ].map(([label, you, cut]) => {
                  const gap = (you as number) - (cut as number);
                  return (
                    <tr key={label as string} className={label === "Total" ? "font-bold" : undefined}>
                      <td className="py-2.5">{label}</td>
                      <td className="py-2.5 text-right">{you}</td>
                      <td className="py-2.5 text-right text-muted-foreground">{cut}</td>
                      <td className={cn("py-2.5 text-right font-semibold", gap >= 0 ? "text-success" : "text-danger")}>
                        {gap >= 0 ? "+" : "−"}{Math.abs(gap)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-caption text-muted-foreground">
              Safe means at least {r.band} marks above the total cut-off with every section cleared. Past cut-offs are a guide, not a guarantee.
            </p>
          </Card>
        ) : null}
      </div>

      {/* Retake comparison */}
      {previous && (
        <section className="flex flex-col gap-4" aria-labelledby="compare">
          <SectionTitle><span id="compare">Compared with attempt {previous.attemptNumber}</span></SectionTitle>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <Card className="gap-0 p-0 md:p-0">
              <table className="w-full text-body-sm">
                <thead className="bg-muted">
                  <tr className="text-left text-overline uppercase text-muted-foreground">
                    <th className="px-4 py-3 font-bold">Measure</th>
                    <th className="px-4 py-3 text-right font-bold">Before</th>
                    <th className="px-4 py-3 text-right font-bold">Now</th>
                    <th className="px-4 py-3 text-right font-bold">Change</th>
                  </tr>
                </thead>
                <tbody className="tabular divide-y">
                  {[
                    ["Total", previous.scoreTotal!, attempt.scoreTotal!, false],
                    ["Maths", sec(previous.sectionScores, "maths")?.score ?? 0, sec(attempt.sectionScores, "maths")?.score ?? 0, false],
                    ["English", sec(previous.sectionScores, "english")?.score ?? 0, sec(attempt.sectionScores, "english")?.score ?? 0, false],
                    ["Correct", previous.correctCount, attempt.correctCount, false],
                    ["Wrong", previous.wrongCount, attempt.wrongCount, true],
                    ["Skipped", previous.skippedCount, attempt.skippedCount, true],
                  ].map(([label, before, now, lowerIsBetter]) => {
                    const d = (now as number) - (before as number);
                    return (
                      <tr key={label as string}>
                        <td className="px-4 py-3">{label}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{before}</td>
                        <td className="px-4 py-3 text-right font-semibold">{now}</td>
                        <td className="px-4 py-3 text-right"><DeltaChip value={d} lowerIsBetter={lowerIsBetter as boolean} /></td>
                      </tr>
                    );
                  })}
                  <tr>
                    <td className="px-4 py-3">Time used</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{formatMinutes(previous.timeUsedSeconds)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatMinutes(attempt.timeUsedSeconds)}</td>
                    <td className="px-4 py-3 text-right text-caption text-muted-foreground">
                      {attempt.timeUsedSeconds <= previous.timeUsedSeconds ? "faster" : "slower"}
                    </td>
                  </tr>
                </tbody>
              </table>
              {best && best.scoreTotal! > attempt.scoreTotal! && (
                <p className="border-t px-4 py-3 text-caption text-muted-foreground">Your best on this test is {best.scoreTotal} (attempt {best.attemptNumber}).</p>
              )}
            </Card>
            <Card>
              <h3 className="text-h4">Score across attempts</h3>
              <TrendChart
                data={r.history}
                xKey="label"
                series={[
                  { key: "score", label: "Total", color: 1 },
                  { key: "maths", label: "Maths", color: 3 },
                  { key: "english", label: "English", color: 2 },
                ]}
                reference={cutoff ? { value: cutoff.totalCutoff, label: `Cut-off ${cutoff.totalCutoff}` } : undefined}
                height={240}
                summary={`Your total score on ${test.name} went ${r.history.map((h) => h.score).join(", then ")}.`}
              />
            </Card>
          </div>
          {r.changed.length > 0 && (
            <Card>
              <h3 className="text-h4">Questions that changed</h3>
              <div className="grid gap-6 md:grid-cols-2">
                {(["improved", "worse"] as const).map((dir) => {
                  const list = r.changed.filter((c) => c.direction === dir);
                  return (
                    <div key={dir} className="flex flex-col gap-2">
                      <p className={cn("flex items-center gap-2 text-body-sm font-bold", dir === "improved" ? "text-success" : "text-danger")}>
                        {dir === "improved" ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
                        {dir === "improved" ? `Wrong → right (${list.length})` : `Right → wrong (${list.length})`}
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {list.slice(0, 24).map((c) => (
                          <li key={c.index}>
                            <Link
                              href={`/app/attempt/${attempt.id}/review#q-${c.index + 1}`}
                              className="tabular grid h-8 min-w-10 place-items-center rounded-sm border bg-card px-2 text-caption font-bold hover:bg-muted"
                            >
                              Q{c.index + 1}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </section>
      )}

      {/* Topics + time */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-4" aria-labelledby="topics">
          <SectionTitle><span id="topics">Topics, weakest first</span></SectionTitle>
          <Card className="gap-0 p-0 md:p-0">
            <ul className="divide-y">
              {r.topics.length === 0 && <li className="px-4 py-3 text-body-sm text-muted-foreground">You didn&apos;t answer any questions in this attempt.</li>}
              {r.topics.map((t) => (
                <li key={t.topic.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body-sm font-semibold">{t.topic.name}</span>
                    <span className="text-caption text-muted-foreground">{t.topic.area} · {t.answered} answered</span>
                  </div>
                  <div className="flex items-center gap-3 sm:w-64">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div className={cn("h-full rounded-full", t.topic.subject === "maths" ? "bg-chart-1" : "bg-chart-2")} style={{ width: `${t.accuracy}%` }} />
                    </div>
                    <span className="tabular w-11 text-right text-body-sm font-bold">{t.accuracy}%</span>
                    {t.previous !== null && <DeltaChip value={t.accuracy - t.previous} unit="%" />}
                  </div>
                  <Button asChild variant="ghost" size="sm" className="self-start sm:self-auto">
                    <Link href={`/app/topicals/${t.topic.id}`}>Practise</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="time">
          <SectionTitle><span id="time">Time</span></SectionTitle>
          <Card>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-caption text-muted-foreground">Time used</dt>
                <dd className="tabular text-h3">{formatMinutes(attempt.timeUsedSeconds)}</dd>
                {test.durationSeconds && <dd className="text-caption text-muted-foreground">of {formatMinutes(test.durationSeconds)}</dd>}
              </div>
              <div>
                <dt className="text-caption text-muted-foreground">Per answered question</dt>
                <dd className="tabular text-h3">{formatMinutes(answered ? attempt.timeUsedSeconds / answered : 0)}</dd>
                {test.durationSeconds && <dd className="text-caption text-muted-foreground">target {formatMinutes(test.durationSeconds / Math.max(1, r.questions.length))}</dd>}
              </div>
            </dl>
            <div className="flex flex-col gap-2 border-t pt-4">
              <p className="text-body-sm font-bold">Slowest questions</p>
              <ul className="flex flex-col divide-y">
                {r.slowest.map((s) => {
                  const correct = s.selected === s.question.correctOption;
                  return (
                    <li key={s.index}>
                      <Link href={`/app/attempt/${attempt.id}/review#q-${s.index + 1}`} className="flex items-center gap-3 py-2.5 hover:underline">
                        <span className="tabular w-10 text-caption font-bold text-muted-foreground">Q{s.index + 1}</span>
                        <MathText className="line-clamp-1 flex-1 text-body-sm">{s.question.stem}</MathText>
                        {s.selected === null ? (
                          <CircleMinus className="size-4 shrink-0 text-muted-foreground" aria-label="Skipped" />
                        ) : correct ? (
                          <CircleCheck className="size-4 shrink-0 text-success" aria-label="Correct" />
                        ) : (
                          <CircleX className="size-4 shrink-0 text-danger" aria-label="Wrong" />
                        )}
                        <span className="tabular flex items-center gap-1 text-caption text-muted-foreground">
                          <Clock className="size-3.5" aria-hidden /> {formatMinutes(s.timeSpentSeconds)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
        </section>
      </div>

      {test.type === "mock" && attempt.scoreTotal! < attempt.maxTotal && (
        <ImproveBox attemptId={attempt.id} score={attempt.scoreTotal!} max={attempt.maxTotal} missed={counts.wrong + counts.skipped} weakest={weakest && { ...weakest.topic, accuracy: weakest.accuracy }}>
          {offerBooks(r.profile, settings.bookPack, orders) && <BooksCard compact pack={settings.bookPack} accounts={settings.paymentAccounts} profile={r.profile} />}
        </ImproveBox>
      )}

      <div>
        <Button asChild variant="ghost"><Link href="/app">Back to dashboard</Link></Button>
      </div>
    </div>
  );
}
