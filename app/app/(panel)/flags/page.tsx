import { Check, Flag, MessageSquareReply } from "lucide-react";
import type { Metadata } from "next";

import { FlagStatusBadge } from "@/components/product/badges";
import { EmptyState } from "@/components/product/feedback";
import { MathText } from "@/components/product/math-text";
import { PageHeader } from "@/components/product/page-header";
import { flagReasonLabel } from "@/components/student/labels";
import { listMyFlags } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { FlagStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My reports" };

const steps = ["Open", "Under review", "Resolved"] as const;
const stepIndex: Record<FlagStatus, number> = { open: 0, under_review: 1, fixed: 2, no_change: 2 };

function Timeline({ status }: { status: FlagStatus }) {
  const current = stepIndex[status];
  const labels = [...steps.slice(0, 2), status === "no_change" ? "No change needed" : "Fixed"];
  return (
    <ol className="flex items-center gap-2" aria-label="Report status">
      {labels.map((label, i) => {
        const done = i < current || (i === current && i === 2);
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full border-2 text-caption font-bold",
                done ? "border-primary bg-primary text-primary-foreground dark:border-navy-300 dark:bg-navy-300 dark:text-neutral-900" : active ? "border-primary text-primary dark:border-navy-300 dark:text-navy-200" : "border-input text-muted-foreground",
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span className={cn("text-caption", active ? "font-bold text-foreground" : "text-muted-foreground")}>{label}</span>
            {i < labels.length - 1 && <span className={cn("hidden h-0.5 flex-1 rounded-full sm:block", i < current ? "bg-primary dark:bg-navy-300" : "bg-border")} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

export default async function FlagsPage() {
  const items = await listMyFlags();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Track" title="My reports" description="Questions you've reported, and what we did about them." />
      {items.length === 0 ? (
        <EmptyState icon={Flag} title="No reports yet" description="If a question looks wrong, use Report question on the test or review screen." />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map(({ flag, question }) => (
            <li key={flag.id} className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-overline uppercase text-muted-foreground">
                    {question.code} · {flagReasonLabel[flag.reason]}
                  </p>
                  <MathText as="p" className="line-clamp-2 max-w-prose text-body font-semibold">{question.stem}</MathText>
                </div>
                <FlagStatusBadge status={flag.status} />
              </div>
              <Timeline status={flag.status} />
              {flag.comment && (
                <p className="text-body-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">You wrote:</span> {flag.comment}
                  {flag.suggestedOption && ` (suggested option ${flag.suggestedOption})`}
                </p>
              )}
              {flag.adminReply && (
                <div className="flex gap-3 rounded-md bg-muted p-3">
                  <MessageSquareReply className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div>
                    <p className="text-body-sm font-semibold">Reply from Shahkar Prep</p>
                    <p className="text-body-sm">{flag.adminReply}</p>
                  </div>
                </div>
              )}
              <p className="text-caption text-muted-foreground">Reported on {formatDate(flag.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
