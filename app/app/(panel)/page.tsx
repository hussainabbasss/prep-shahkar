import { ArrowRight, CalendarDays, ClipboardList, Play, Target } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "@/components/link";

import { BookSpot } from "@/components/books/book-spot";
import { BooksCard } from "@/components/books/books-card";
import { OrderBadge } from "@/components/books/order-badge";
import { TrendChart } from "@/components/charts";
import { PredictorBadge } from "@/components/product/badges";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { SectionTitle } from "@/components/product/page-header";
import { StatCard } from "@/components/product/stat-card";
import { ProgressBar } from "@/components/student/progress-bar";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BOOKS_COOKIE, isActive, offerBooks } from "@/lib/books";
import { getSettings, getStudentDashboard, listMyOrders } from "@/lib/data";
import { formatDate, formatMinutes } from "@/lib/format";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const [d, orders, settings] = await Promise.all([getStudentDashboard(), listMyOrders(), getSettings()]);
  const order = orders?.find(isActive);
  const closedBig = (await cookies()).get(BOOKS_COOKIE)?.value === d.profile.id;
  const firstName = d.profile.fullName.split(" ")[0];
  const unfinished = d.unfinished[0];
  const remaining = unfinished?.attempt.deadlineAt ? (new Date(unfinished.attempt.deadlineAt).getTime() - Date.now()) / 1000 : 0;

  const books = { pack: settings.bookPack, accounts: settings.paymentAccounts, profile: d.profile };
  const prep = (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-overline uppercase text-muted-foreground">Home</p>
          <h1 className="text-h1-m md:text-h1">Welcome back, {firstName}</h1>
          <p className="text-body text-muted-foreground">
            Preparing for <span className="font-semibold text-foreground">{d.profile.targetProgram}</span>, Round {d.profile.targetRound}.
          </p>
        </div>
        {d.daysToTest !== null && d.daysToTest >= 0 && d.examDate && (
          <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
            <CalendarDays className="size-5 text-muted-foreground" aria-hidden />
            <div>
              <p className="tabular text-h4">{d.daysToTest === 0 ? "Today" : `${d.daysToTest} day${d.daysToTest === 1 ? "" : "s"}`}</p>
              <p className="text-caption text-muted-foreground">{d.daysToTest > 0 && "until "}Round {d.profile.targetRound} ({formatDate(d.examDate)})</p>
            </div>
          </div>
        )}
      </div>

      {d.announcement && (
        <InlineAlert tone={d.announcement.type === "warning" ? "warning" : "info"} title="Announcement">
          {d.announcement.text}
        </InlineAlert>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Next step */}
        <Card className="border-navy-200 dark:border-navy-600">
          <p className="text-overline uppercase text-muted-foreground">Next step</p>
          {unfinished ? (
            <>
              <div className="flex flex-col gap-1">
                <CardTitle as="h2" className="text-h3-m md:text-h3">Finish {unfinished.test.name}</CardTitle>
                <CardDescription>
                  You&apos;ve answered {unfinished.answered} of {unfinished.total} questions. About {formatMinutes(Math.max(0, remaining))} left on the clock.
                </CardDescription>
              </div>
              <ProgressBar value={(unfinished.answered / Math.max(1, unfinished.total)) * 100} label="Questions answered" />
              <div>
                <Button asChild size="lg">
                  <Link href={`/app/attempt/${unfinished.attempt.id}`}>
                    <Play /> Resume
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <>
              <CardTitle as="h2">Take your next mock</CardTitle>
              <Button asChild size="lg"><Link href="/app/mocks">See mock exams</Link></Button>
            </>
          )}
        </Card>

        {/* Predicted standing */}
        <Card>
          <div className="flex items-start justify-between gap-3">
            <p className="text-overline uppercase text-muted-foreground">Predicted standing</p>
            {d.prediction && <PredictorBadge band={d.prediction.band} />}
          </div>
          {d.latest && d.cutoff && d.prediction ? (
            <div className="flex flex-col gap-3">
              <p className="flex items-baseline gap-2">
                <span className="tabular text-h2-m md:text-h2">{d.latest.attempt.scoreTotal}</span>
                <span className="tabular text-body-sm text-muted-foreground">/ {d.latest.attempt.maxTotal}</span>
              </p>
              <p className="text-body-sm text-muted-foreground">
                Your latest mock ({d.latest.test.name}) vs the {d.cutoff.program} cut-off of{" "}
                <span className="tabular font-semibold text-foreground">{d.cutoff.totalCutoff}</span> (Round {d.cutoff.round}, {d.cutoff.year}).{" "}
                {d.prediction.gap >= 0 ? `${d.prediction.gap} marks above.` : `${Math.abs(d.prediction.gap)} marks below.`}
              </p>
              <Link href={`/app/attempt/${d.latest.attempt.id}/result`} className="inline-flex items-center gap-1 text-body-sm font-semibold text-info hover:underline">
                See full result <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <p className="text-body-sm text-muted-foreground">Take a mock to see how you compare with the cut-off.</p>
          )}
        </Card>
      </div>
    </>
  );

  return (
    <div className="flex flex-col gap-8">
      {offerBooks(d.profile, settings.bookPack, orders) ? <BookSpot userId={d.profile.id} closed={closedBig} big={<BooksCard {...books} />} small={<BooksCard compact {...books} />}>{prep}</BookSpot> : prep}
      {order && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border bg-card px-4 py-3 md:px-6">
          <p className="mr-auto text-body-sm"><span className="font-semibold">Your book pack</span> <span className="tabular text-muted-foreground">Order #{order.number}</span></p>
          <OrderBadge status={order.status} />
          <Button asChild size="sm" variant="secondary"><Link href="/app/books">Track your books <ArrowRight /></Link></Button>
        </div>
      )}

      <section aria-labelledby="stats" className="flex flex-col gap-4">
        <h2 id="stats" className="sr-only">Quick stats</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Mocks taken" value={d.stats.mocksTaken} hint={d.stats.averageMock ? `Average ${d.stats.averageMock} / 360` : undefined} />
          <StatCard label="Maths accuracy" value={d.stats.mathsAccuracy === null ? "—" : `${d.stats.mathsAccuracy}%`} hint="Of questions you answered" />
          <StatCard label="English accuracy" value={d.stats.englishAccuracy === null ? "—" : `${d.stats.englishAccuracy}%`} hint="Of questions you answered" />
          <StatCard label="Questions answered" value={d.stats.questionsAnswered.toLocaleString("en-US")} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-labelledby="weakest" className="flex flex-col gap-4">
          <SectionTitle><span id="weakest">Weakest topics</span></SectionTitle>
          {d.weakest.length ? (
            <ul className="flex flex-col gap-3">
              {d.weakest.map((w) => (
                <li key={w.topic.id}>
                  <Card className="gap-3 md:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-body font-semibold">{w.topic.name}</p>
                        <p className="text-caption text-muted-foreground">{w.topic.area} · {w.answered} answered</p>
                      </div>
                      <span className="tabular text-h4">{w.accuracy}%</span>
                    </div>
                    <ProgressBar value={w.accuracy} label={`${w.topic.name} accuracy`} />
                    <div>
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/app/topicals/${w.topic.id}`}><Target /> Practise now</Link>
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Target} title="No weak spots yet" description="Answer a few questions and we'll show where to focus." />
          )}
        </section>

        <section aria-labelledby="trend" className="flex flex-col gap-4">
          <SectionTitle action={<Button asChild variant="ghost" size="sm"><Link href="/app/progress">All progress</Link></Button>}>
            <span id="trend">Mock scores</span>
          </SectionTitle>
          <Card>
            {d.mockTrend.length ? (
              <TrendChart
                data={d.mockTrend}
                xKey="label"
                series={[{ key: "score", label: "Total", color: 1 }]}
                reference={d.cutoff ? { value: d.cutoff.totalCutoff, label: `Cut-off ${d.cutoff.totalCutoff}` } : undefined}
                yDomain={[0, 360]}
                height={240}
                summary={`Your mock scores: ${d.mockTrend.map((m) => `${m.label} ${m.score}`).join(", ")}.`}
              />
            ) : (
              <EmptyState icon={ClipboardList} title="No mocks yet" description="Take your first mock to see your score here." action={<Button asChild><Link href="/app/mocks">Start a mock</Link></Button>} className="border-0" />
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
