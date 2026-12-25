import { Gauge, Play, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";

import { EmptyState } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { StartTest } from "@/components/student/start-test";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listDrills } from "@/lib/data";
import { formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Speed drills" };

export default async function DrillsPage() {
  const drills = await listDrills();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Practise"
        title="Speed drills"
        description="Short timed sets to build exam pace. Target pace is the real paper's: 90 questions in 2 h 45 min, about 0.55 questions a minute."
      />
      {drills.length === 0 ? (
        <EmptyState icon={Timer} title="No drills yet" description="Speed drills will appear here soon." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {drills.map(({ test, targetPace, lastPace, lastScore, lastMax, lastAttemptId, inProgressId }) => {
            const onPace = lastPace !== null && lastPace >= targetPace;
            return (
              <li key={test.id}>
                <Card className="h-full justify-between">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle as="h2">{test.name}</CardTitle>
                      <Badge tone="neutral"><Timer aria-hidden /> {formatMinutes(test.durationSeconds ?? 0)}</Badge>
                    </div>
                    <CardDescription>{test.description}</CardDescription>
                    <dl className="grid grid-cols-3 gap-3 rounded-md bg-muted p-3">
                      <div>
                        <dt className="text-caption text-muted-foreground">Questions</dt>
                        <dd className="tabular text-body font-semibold">{test.questionCount}</dd>
                      </div>
                      <div>
                        <dt className="text-caption text-muted-foreground">Target pace</dt>
                        <dd className="tabular text-body font-semibold">{targetPace.toFixed(1)}/min</dd>
                      </div>
                      <div>
                        <dt className="text-caption text-muted-foreground">Your last pace</dt>
                        <dd className={cn("tabular flex items-center gap-1 text-body font-semibold", lastPace !== null && (onPace ? "text-success" : "text-warning"))}>
                          {lastPace !== null ? (
                            <>
                              <Gauge className="size-4" aria-hidden /> {lastPace.toFixed(1)}/min
                              <span className="sr-only">{onPace ? "on target" : "below target"}</span>
                            </>
                          ) : (
                            "—"
                          )}
                        </dd>
                      </div>
                    </dl>
                    {lastPace !== null && (
                      <p className="text-caption text-muted-foreground">
                        {onPace ? "On target pace." : "Below target pace. Try again and aim to move on sooner."} Last score {lastScore} / {lastMax}.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <StartTest testId={test.id} variant={lastAttemptId && !inProgressId ? "secondary" : "primary"} className="w-full sm:w-auto">
                      <Play /> {inProgressId ? "Resume" : lastAttemptId ? "Try again" : "Start drill"}
                    </StartTest>
                    {lastAttemptId && (
                      <Button asChild variant="ghost" className="w-full sm:w-auto">
                        <Link href={`/app/attempt/${lastAttemptId}/result`}>Last result</Link>
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
