import { ChartLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { BarsChart, TrendChart } from "@/components/charts";
import { EmptyState } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { StatCard } from "@/components/product/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getProgress } from "@/lib/data";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const p = await getProgress();
  const first = p.mockTrend[0];
  const last = p.mockTrend.at(-1);
  const totalAnswered = p.perDay.reduce((s, d) => s + d.answered, 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Track" title="Progress" description="How your scores, accuracy and pace are changing over time." />

      {p.mockTrend.length === 0 && totalAnswered === 0 ? (
        <EmptyState icon={ChartLine} title="Nothing to chart yet" description="Take a mock and practise a few topics to see your progress." action={<Button asChild><Link href="/app/mocks">Start a mock</Link></Button>} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Latest mock" value={last?.total ?? "—"} suffix={last && "/ 360"} delta={first && last && p.mockTrend.length > 1 ? last.total - first.total : undefined} hint={p.mockTrend.length > 1 ? "Change since your first mock" : undefined} />
            <StatCard label="Answered, 28 days" value={totalAnswered.toLocaleString("en-US")} />
            <StatCard label="Avg time, Maths" value={p.avgTime.maths ? `${Math.round(p.avgTime.maths)} s` : "—"} hint="Target pace: 110 s" />
            <StatCard label="Avg time, English" value={p.avgTime.english ? `${Math.round(p.avgTime.english)} s` : "—"} hint="Target pace: 110 s" />
          </div>

          {p.mockTrend.length > 0 && <Card>
            <div className="flex flex-col gap-1">
              <CardTitle as="h2">Mock score trend</CardTitle>
              <CardDescription>Total out of 360, with each section out of 180.</CardDescription>
            </div>
            <TrendChart
              data={p.mockTrend}
              xKey="label"
              series={[
                { key: "total", label: "Total", color: 5 },
                { key: "maths", label: "Maths", color: 1 },
                { key: "english", label: "English", color: 2 },
              ]}
              reference={p.cutoff ? { value: p.cutoff.totalCutoff, label: `${p.cutoff.program} cut-off ${p.cutoff.totalCutoff}` } : undefined}
              yDomain={[0, 360]}
              height={300}
              summary={`Mock totals: ${p.mockTrend.map((m) => `${m.label} ${m.total}`).join(", ")}.`}
            />
          </Card>}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <div className="flex flex-col gap-1">
                <CardTitle as="h2">Accuracy by topic</CardTitle>
                <CardDescription>Weakest first. Practise the top ones.</CardDescription>
              </div>
              <BarsChart
                data={p.topicAccuracy.map((t) => ({ name: t.topic.name, accuracy: t.accuracy }))}
                xKey="name"
                series={[{ key: "accuracy", label: "Accuracy %", color: 1 }]}
                horizontal
                yDomain={[0, 100]}
                height={Math.max(240, p.topicAccuracy.length * 30)}
                categoryWidth={140}
                summary={`Accuracy by topic: ${p.topicAccuracy.map((t) => `${t.topic.name} ${t.accuracy}%`).join(", ")}.`}
              />
            </Card>
            <Card>
              <div className="flex flex-col gap-1">
                <CardTitle as="h2">Questions answered per day</CardTitle>
                <CardDescription>Last 28 days.</CardDescription>
              </div>
              <BarsChart
                data={p.perDay}
                xKey="label"
                series={[{ key: "answered", label: "Answered", color: 1 }]}
                height={300}
                summary={`You answered ${totalAnswered} questions in the last 28 days.`}
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
