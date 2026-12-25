import { History, Play, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { EmptyState } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { DeltaChip } from "@/components/product/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listHistory } from "@/lib/data";
import { formatDateTime, formatMinutes } from "@/lib/format";
import type { TestType } from "@/lib/types";

export const metadata: Metadata = { title: "History" };

const typeLabel: Record<TestType, string> = { mock: "Mock", topical: "Topical", speed: "Speed drill" };

export default async function HistoryPage() {
  const groups = await listHistory();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Track" title="History" description="Every attempt, grouped by test. Open a result or review your answers." />
      {groups.length === 0 ? (
        <EmptyState icon={History} title="No attempts yet" description="Take your first mock to see your score here." action={<Button asChild><Link href="/app/mocks">Start a mock</Link></Button>} />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((g) => (
            <section key={g.test.id} aria-labelledby={`h-${g.test.id}`} className="overflow-hidden rounded-lg border bg-card">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 md:px-6">
                <div className="flex flex-col gap-1">
                  <h2 id={`h-${g.test.id}`} className="text-h4">{g.test.name}</h2>
                  <p className="text-caption text-muted-foreground">
                    {typeLabel[g.test.type]} · {g.attempts.length} attempt{g.attempts.length === 1 ? "" : "s"}
                  </p>
                </div>
                {g.best !== null && (
                  <Badge tone="success"><Trophy aria-hidden /> Best {g.best}</Badge>
                )}
              </header>
              <ul className="divide-y">
                {g.attempts.map(({ attempt: a, change }) => (
                  <li key={a.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
                    <div className="flex items-center gap-4">
                      <span className="tabular grid size-10 shrink-0 place-items-center rounded-md bg-muted text-body-sm font-bold">#{a.attemptNumber}</span>
                      <div className="flex flex-col">
                        {a.status === "in_progress" ? (
                          <p className="text-body font-semibold">In progress</p>
                        ) : (
                          <p className="tabular flex flex-wrap items-center gap-2 text-body font-semibold">
                            {a.scoreTotal} / {a.maxTotal}
                            {change !== null && <DeltaChip value={change} />}
                          </p>
                        )}
                        <p className="tabular text-caption text-muted-foreground">
                          {formatDateTime(a.startedAt)}
                          {a.status !== "in_progress" && ` · ${formatMinutes(a.timeUsedSeconds)}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {a.status === "in_progress" ? (
                        <Button asChild size="sm"><Link href={`/app/attempt/${a.id}`}><Play /> Resume</Link></Button>
                      ) : (
                        <>
                          <Button asChild variant="secondary" size="sm"><Link href={`/app/attempt/${a.id}/result`}>Result</Link></Button>
                          <Button asChild variant="ghost" size="sm"><Link href={`/app/attempt/${a.id}/review`}>Review</Link></Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
