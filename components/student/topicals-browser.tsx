"use client";

import { Clock, Layers } from "lucide-react";
import { TimeAgo } from "@/components/product/time-ago";
import Link from "@/components/link";
import { useState } from "react";

import { EmptyState } from "@/components/product/feedback";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SubjectKey, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./progress-bar";

type Row = { topic: Topic; total: number; answered: number; accuracy: number | null; lastPractised: string | null };
type Difficulty = "mixed" | "easy" | "medium" | "hard";

export function TopicalsBrowser({ rows }: { rows: Row[] }) {
  const [difficulty, setDifficulty] = useState<Difficulty>("mixed");
  const subjects: { key: SubjectKey; label: string }[] = [
    { key: "maths", label: "Maths" },
    { key: "english", label: "English" },
  ];

  return (
    <Tabs defaultValue="maths" className="gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList className="h-11 rounded-full bg-muted p-1">
          {subjects.map((s) => (
            <TabsTrigger key={s.key} value={s.key} className="rounded-full px-5 text-body-sm font-semibold data-[state=active]:bg-card dark:data-[state=active]:bg-card">
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="flex items-center gap-3">
          <span id="difficulty-label" className="text-body-sm font-semibold">Difficulty</span>
          <div role="radiogroup" aria-labelledby="difficulty-label" className="flex rounded-full bg-muted p-1">
            {(["mixed", "easy", "medium", "hard"] as Difficulty[]).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={difficulty === d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "h-9 rounded-full px-3 text-caption font-semibold capitalize transition-colors",
                  difficulty === d ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {subjects.map((s) => {
        const list = rows.filter((r) => r.topic.subject === s.key);
        const areas = [...new Set(list.map((r) => r.topic.area))];
        return (
          <TabsContent key={s.key} value={s.key} className="flex flex-col gap-8">
            {list.length === 0 && <EmptyState icon={Layers} title="No topics yet" description="Topics for this subject will appear here." />}
            {areas.map((area) => (
              <section key={area} aria-labelledby={`area-${area}`} className="flex flex-col gap-3">
                <h2 id={`area-${area}`} className="text-h3-m md:text-h3">{area}</h2>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.filter((r) => r.topic.area === area).map((r) => {
                    const pct = r.total ? (r.answered / r.total) * 100 : 0;
                    return (
                      <li key={r.topic.id}>
                        <Link
                          href={`/app/topicals/${r.topic.id}${difficulty === "mixed" ? "" : `?difficulty=${difficulty}`}`}
                          className="flex h-full flex-col gap-3 rounded-lg border bg-card p-4 transition-[box-shadow,border-color] duration-200 ease-out hover:border-navy-200 hover:shadow-md md:p-5 dark:hover:border-navy-600"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-body font-semibold">{r.topic.name}</p>
                              <p className="text-caption text-muted-foreground">{r.topic.description}</p>
                            </div>
                            <span className="tabular shrink-0 text-body-sm text-muted-foreground">{r.total} Qs</span>
                          </div>
                          <ProgressBar value={pct} label={`${r.topic.name}: ${r.answered} of ${r.total} answered`} />
                          <div className="flex items-center justify-between gap-3 text-caption text-muted-foreground">
                            <span className="tabular">
                              {r.answered}/{r.total} answered
                              {r.accuracy !== null && <> · <span className="font-semibold text-foreground">{r.accuracy}%</span> correct</>}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="size-3.5" aria-hidden />
                              {r.lastPractised ? <TimeAgo iso={r.lastPractised} /> : "Not started"}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
