import { Check } from "lucide-react";

import { orderSteps, stepLabels } from "@/lib/books";
import { formatShortDate } from "@/lib/format";
import type { BookOrder } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The five steps of an order: down the page on phones, across it from sm. */
export function OrderTracker({ order }: { order: BookOrder }) {
  const now = orderSteps.indexOf(order.status as (typeof orderSteps)[number]);
  const at = (step: string) => (step === "placed" ? order.createdAt : order.history.findLast((h) => h.status === step)?.at);
  return (
    <ol className="flex flex-col sm:grid sm:grid-cols-5" aria-label={`Progress of order #${order.number}`}>
      {orderSteps.map((step, i) => {
        const done = i <= now, date = done && at(step);
        return (
          <li key={step} aria-current={i === now ? "step" : undefined} className="relative flex gap-3 pb-5 last:pb-0 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center">
            {i > 0 && <span aria-hidden className={cn("absolute hidden h-0.5 sm:top-[13px] sm:right-1/2 sm:block sm:w-full", done ? "bg-success" : "bg-border")} />}
            {i < 4 && <span aria-hidden className={cn("absolute top-7 bottom-0 left-[13px] w-0.5 sm:hidden", i < now ? "bg-success" : "bg-border")} />}
            <span className={cn("tabular relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 text-caption font-bold", done ? "border-success bg-success text-card" : "border-border bg-card text-muted-foreground")}>
              {done ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            <span className="flex flex-col pt-0.5 sm:pt-0">
              <span className={cn("text-body-sm", i === now ? "font-bold" : done ? "font-semibold" : "text-muted-foreground")}>{stepLabels[step]}<span className="sr-only">{done ? " (done)" : " (not yet)"}</span></span>
              {date && <span className="text-caption text-muted-foreground">{formatShortDate(date)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
