import { ClipboardList, Lock, Play, RotateCcw, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { EmptyState } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listMocks } from "@/lib/data";
import { formatDate, formatMinutes } from "@/lib/format";

export const metadata: Metadata = { title: "Mock exams" };

export default async function MocksPage() {
  const mocks = await listMocks();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Practise"
        title="Mock exams"
        description="Full papers in the IBA pattern: 45 Maths + 45 English, 2 h 45 min, no negative marking. Retakes are unlimited."
      />
      {mocks.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No mocks yet" description="New mock exams will appear here as soon as they're published." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mocks.map(({ test, attempts, best, last, inProgress, locked }) => (
            <li key={test.id}>
              <Card className="h-full justify-between">
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle as="h2" className="text-h3-m md:text-h3">{test.name}</CardTitle>
                    {locked ? (
                      <Badge tone="neutral"><Lock aria-hidden /> Locked</Badge>
                    ) : inProgress ? (
                      <Badge tone="warning"><Play aria-hidden /> In progress</Badge>
                    ) : attempts > 0 ? (
                      <Badge tone="success"><Trophy aria-hidden /> Best {best}</Badge>
                    ) : (
                      <Badge tone="info">New</Badge>
                    )}
                  </div>
                  <CardDescription>
                    {test.questionCount} questions · {formatMinutes(test.durationSeconds ?? 0)}
                  </CardDescription>
                  <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted p-3">
                    <div>
                      <dt className="text-caption text-muted-foreground">Attempts</dt>
                      <dd className="tabular text-body font-semibold">{attempts}</dd>
                    </div>
                    <div>
                      <dt className="text-caption text-muted-foreground">Last score</dt>
                      <dd className="tabular text-body font-semibold">{last ? `${last.scoreTotal} / ${last.maxTotal}` : "—"}</dd>
                    </div>
                  </dl>
                </div>
                <div className="flex flex-wrap gap-3">
                  {locked ? (
                    <p className="text-body-sm text-muted-foreground">Unlocks on {formatDate(test.visibleFrom)}</p>
                  ) : inProgress ? (
                    <Button asChild className="w-full sm:w-auto">
                      <Link href={`/app/attempt/${inProgress.id}`}><Play /> Resume</Link>
                    </Button>
                  ) : (
                    <>
                      <Button asChild variant={attempts ? "secondary" : "primary"} className="w-full sm:w-auto">
                        <Link href={`/app/mocks/${test.id}`}>{attempts ? <><RotateCcw /> Retake</> : "Start mock"}</Link>
                      </Button>
                      {last && (
                        <Button asChild variant="ghost" className="w-full sm:w-auto">
                          <Link href={`/app/attempt/${last.id}/result`}>Last result</Link>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
