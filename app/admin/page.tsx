import { CircleAlert, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { DashboardFilters } from "@/components/admin/dashboard-filters";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "@/components/admin/table";
import { BarsChart, TrendChart } from "@/components/charts";
import { MathText } from "@/components/product/math-text";
import { PageHeader, SectionTitle } from "@/components/product/page-header";
import { StatCard } from "@/components/product/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminStats, getSiteStats } from "@/lib/data";
import { formatDate, formatMinutes, formatMoney } from "@/lib/format";
import type { Question } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ range?: string; round?: string }> }) {
  const q = await searchParams;
  const range = ["7", "30", "90", "all"].includes(q.range ?? "") ? q.range! : "30";
  const round = ["1", "2", "3"].includes(q.round ?? "") ? q.round! : "all";
  const days = range === "all" ? null : Number(range);
  const [s, site] = await Promise.all([getAdminStats(days, round === "all" ? null : Number(round)), getSiteStats(days)]);
  const period = range === "all" ? "all time" : `last ${range} days`;
  const chartPeriod = `last ${range === "all" ? 90 : range} days`;
  const t = s.totals;
  const scored = s.daily.filter((d) => d.avgMock !== null).map((d) => ({ label: d.label, avgMock: d.avgMock! }));
  const avgLast = scored.at(-1)?.avgMock;
  const daily = s.daily.map(({ label, approvals, mock, topical, speed }) => ({ label, approvals, mock, topical, speed }));
  const total = (k: "approvals" | "mock" | "topical" | "speed") => daily.reduce((n, d) => n + d[k], 0);
  const share = (n: number) => (site?.visitors ? `${Math.round((n / site.visitors) * 1000) / 10}%` : "—");
  const slowest = s.content.avgTimeByTopic[0];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard" description="Sign-ups, revenue, activity and content health." actions={<DashboardFilters range={range} round={round} />} />

      <section aria-labelledby="totals" className="flex flex-col gap-4">
        <h2 id="totals" className="sr-only">Totals</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <StatCard label="Approved students" value={t.approved} hint={`${t.approvalsToday} approved today, ${t.approvalsWeek} this week`} />
          <StatCard label="Pending approvals" value={t.pending} hint={t.unpaid ? `Payments to check. ${t.unpaid} more registered but not paid` : "Payments to check"} />
          <StatCard className="max-lg:col-span-2" label="Revenue" value={formatMoney(t.revenue)} hint={`${formatMoney(t.revenue - t.bookRevenue)} from access, ${formatMoney(t.bookRevenue)} from books, ${period}`} />
          <StatCard label="Book sets sold" value={t.booksSold} hint={`All three together, ${period}. ${t.singleBooksSold} single ${t.singleBooksSold === 1 ? "book" : "books"} sold${t.booksToCheck ? `. ${t.booksToCheck} more to check` : ""}`} />
          <StatCard label="Rejected" value={t.rejected} hint="Waiting for resubmission" />
          <StatCard label="Active (7 days)" value={t.active7d} hint="Logged in this week" />
          <StatCard label="Attempts today" value={t.attemptsToday} />
          <StatCard label="Questions answered" value={t.questionsAnswered.toLocaleString("en-US")} hint={period[0].toUpperCase() + period.slice(1)} />
          <StatCard label="Avg mock score" value={avgLast ?? "—"} suffix={avgLast === undefined ? undefined : "/ 360"} hint={scored.length ? `Latest day with a mock, ${scored.at(-1)!.label}` : "No mocks finished yet"} />
        </div>
      </section>

      <section aria-labelledby="traffic" className="flex flex-col gap-4">
        <SectionTitle><span id="traffic">Website visitors</span></SectionTitle>
        {!site ? (
          <p className="rounded-lg border bg-card p-4 text-body-sm text-muted-foreground">Visitor figures aren&apos;t available. Check that the site visits SQL file has been run in Supabase.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Page views" value={site.views.toLocaleString("en-US")} hint={`Public pages, ${period}`} />
              <StatCard label="Unique visitors" value={site.visitors.toLocaleString("en-US")} hint="Counted once per browser" />
              <StatCard label="Visitors who registered" value={share(site.registered)} hint={`${site.registered.toLocaleString("en-US")} of ${site.visitors.toLocaleString("en-US")} visitors`} />
              <StatCard label="Visitors who bought" value={share(site.buyers)} hint={`Conversion rate: ${site.buyers.toLocaleString("en-US")} of ${site.visitors.toLocaleString("en-US")} visitors`} />
            </div>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle as="h3">Visits per day</CardTitle>
                  <CardDescription>
                    {chartPeriod[0].toUpperCase() + chartPeriod.slice(1)}, all rounds. Logged-in students and admins aren&apos;t counted.
                    {site.since && ` Counting began on ${formatDate(site.since)}.`}
                  </CardDescription>
                </div>
              </CardHeader>
              {!site.since ? <NoData /> : <TrendChart
                data={site.daily}
                xKey="label"
                series={[{ key: "views", label: "Page views", color: 1 }, { key: "visitors", label: "Unique visitors", color: 2 }]}
                summary={`${site.daily.reduce((n, d) => n + d.views, 0)} page views in the ${chartPeriod}.`}
              />}
            </Card>
          </>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h2">Approvals</CardTitle>
              <CardDescription>Payments approved per day, {chartPeriod}</CardDescription>
            </div>
          </CardHeader>
          <TrendChart
            data={daily}
            xKey="label"
            series={[{ key: "approvals", label: "Approvals", color: 1 }]}
            summary={`${total("approvals")} payments approved in the ${chartPeriod}.`}
          />
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h2">Attempts per day</CardTitle>
              <CardDescription>By test type, last {Math.min(14, daily.length)} days</CardDescription>
            </div>
          </CardHeader>
          <BarsChart
            data={daily.slice(-14)}
            xKey="label"
            stacked
            series={[
              { key: "mock", label: "Mocks", color: 1 },
              { key: "topical", label: "Topicals", color: 3 },
              { key: "speed", label: "Speed drills", color: 2 },
            ]}
            summary={`Attempts per day, stacked by test type. In the ${chartPeriod}: ${total("mock")} mocks, ${total("topical")} topic practice, ${total("speed")} speed drills.`}
          />
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h2">Average mock score</CardTitle>
              <CardDescription>Out of 360</CardDescription>
            </div>
          </CardHeader>
          {scored.length === 0 ? <NoData /> : <TrendChart
            data={scored}
            xKey="label"
            series={[{ key: "avgMock", label: "Average score", color: 1 }]}
            summary={`Average mock score per day: ${scored.map((d) => `${d.label} ${d.avgMock}`).join(", ")}.`}
          />}
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h2">Students by program</CardTitle>
              <CardDescription>Approved students, by target program</CardDescription>
            </div>
          </CardHeader>
          {s.byProgram.length === 0 ? <NoData /> : <BarsChart
            data={s.byProgram}
            xKey="name"
            horizontal
            categoryWidth={150}
            series={[{ key: "students", label: "Students", color: 1 }]}
            summary={`Students by target program: ${s.byProgram.map((p) => `${p.name} ${p.students}`).join(", ")}.`}
          />}
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h2">Students by city</CardTitle>
            </div>
          </CardHeader>
          {s.byCity.length === 0 ? <NoData /> : <BarsChart data={s.byCity} xKey="name" horizontal categoryWidth={90} height={220} series={[{ key: "students", label: "Students", color: 3 }]} summary={`Students by city: ${s.byCity.map((c) => `${c.name} ${c.students}`).join(", ")}.`} />}
        </Card>
        <div className="flex flex-col gap-3">
          <SectionTitle action={<Button asChild variant="secondary" size="sm"><Link href="/admin/settings#referrals">Create or edit codes</Link></Button>}>Referral codes</SectionTitle>
          {s.referrals.length === 0 && <p className="rounded-lg border bg-card p-4 text-body-sm text-muted-foreground">No referral codes yet.</p>}
          <AdminTable label="Referral codes" className={s.referrals.length === 0 ? "md:hidden" : undefined}>
            <THead>
              <tr>
                <Th>Code</Th>
                <Th>Ambassador</Th>
                <Th numeric>Sign-ups</Th>
                <Th numeric>Revenue</Th>
                <Th numeric>Commission owed</Th>
                <Th>Status</Th>
              </tr>
            </THead>
            <tbody>
              {s.referrals.map((r) => (
                <Tr key={r.code}>
                  <Td className="font-bold">{r.code}</Td>
                  <Td>{r.ambassadorName}</Td>
                  <Td numeric>{r.signups}</Td>
                  <Td numeric>{formatMoney(r.revenue)}</Td>
                  <Td numeric>{formatMoney(r.signups * r.commission)}</Td>
                  <Td>{r.active ? <Badge tone="success" size="sm">Active</Badge> : <Badge tone="neutral" size="sm">Inactive</Badge>}</Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {s.referrals.map((r) => (
              <MobileCard key={r.code}>
                <div className="flex items-center justify-between">
                  <p className="font-bold">{r.code}</p>
                  {r.active ? <Badge tone="success" size="sm">Active</Badge> : <Badge tone="neutral" size="sm">Inactive</Badge>}
                </div>
                <p className="text-body-sm text-muted-foreground">{r.ambassadorName}</p>
                <p className="tabular text-body-sm">{r.signups} sign-ups · {formatMoney(r.revenue)}</p>
              </MobileCard>
            ))}
          </MobileList>
        </div>
      </section>

      <section aria-labelledby="health" className="flex flex-col gap-4">
        <SectionTitle action={<Button asChild variant="secondary" size="sm"><Link href="/admin/questions">Open question bank</Link></Button>}>
          <span id="health">Content health</span>
        </SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {s.content.bySubject.map((b) => (
            <StatCard key={b.subject} label={`${b.subject === "maths" ? "Maths" : "English"} questions`} value={b.published} suffix="published" hint={`${b.draft} in draft`} />
          ))}
          <StatCard label="Open flags" value={s.content.openFlags} hint={s.content.oldestOpenFlagDays === null ? "Nothing waiting" : `Oldest is ${s.content.oldestOpenFlagDays} day${s.content.oldestOpenFlagDays === 1 ? "" : "s"} old`} />
          <StatCard label="Suspicious" value={s.content.suspicious.length} hint="Likely wrong answer key" />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <QuestionList title="Hardest" description="Lowest % correct" items={s.content.hardest} />
          <QuestionList title="Easiest" description="Highest % correct" items={s.content.easiest} />
          <QuestionList title="Suspicious" description="Open flags or a wrong option chosen more often than the key" items={s.content.suspicious} warn />
        </div>
        <Card>
          <CardHeader>
            <div>
              <CardTitle as="h3">Average time per question</CardTitle>
              <CardDescription>By topic, in seconds</CardDescription>
            </div>
          </CardHeader>
          {!slowest ? <NoData /> : <BarsChart
            data={s.content.avgTimeByTopic}
            xKey="name"
            horizontal
            categoryWidth={160}
            height={300}
            series={[{ key: "seconds", label: "Seconds", color: 1 }]}
            summary={`Average time per question by topic. Slowest: ${slowest.name}, ${formatMinutes(slowest.seconds)}.`}
          />}
        </Card>
      </section>
    </div>
  );
}

function NoData() {
  return <p className="grid min-h-40 place-items-center rounded-md bg-muted text-body-sm text-muted-foreground">Nothing to show yet.</p>;
}

function QuestionList({ title, description, items, warn }: { title: string; description: string; items: Question[]; warn?: boolean }) {
  return (
    <Card className="gap-3">
      <div>
        <h3 className="flex items-center gap-2 text-h4">
          {warn && <CircleAlert className="size-5 text-warning" aria-hidden />}
          {title}
        </h3>
        <p className="text-caption text-muted-foreground">{description}</p>
      </div>
      {items.length === 0 && <p className="text-body-sm text-muted-foreground">None yet. Questions need at least 5 answers.</p>}
      <ul className="flex flex-col divide-y">
        {items.map((q) => (
          <li key={q.id}>
            <Link href={`/admin/questions/${q.id}`} className="flex items-center gap-3 rounded-sm py-2.5 hover:bg-muted/60">
              <span className="w-14 shrink-0 text-caption font-bold text-muted-foreground">{q.code}</span>
              <MathText className="line-clamp-1 flex-1 text-body-sm">{q.stem}</MathText>
              {q.openFlags > 0 && (
                <span className="flex items-center gap-1 text-caption font-bold text-warning">
                  <Flag className="size-3.5" aria-hidden /> {q.openFlags}
                </span>
              )}
              <span className="tabular w-11 text-right text-body-sm font-bold">{q.timesAnswered ? `${q.percentCorrect}%` : "—"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
