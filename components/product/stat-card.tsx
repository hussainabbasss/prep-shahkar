import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/** Stat card: styling.md §9.7. */
export function StatCard({
  label,
  value,
  suffix,
  delta,
  hint,
  className,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  delta?: number;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2 rounded-lg border bg-card p-4 md:p-5", className)}>
      <p className="text-overline uppercase text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="tabular text-h2-m font-bold md:text-h2">{value}</span>
        {suffix && <span className="tabular text-body-sm text-muted-foreground">{suffix}</span>}
        {delta !== undefined && <DeltaChip value={delta} />}
      </div>
      {hint && <p className="text-caption text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Shows the real change; colour shows whether it is good. Use lowerIsBetter for wrong/skipped counts and time. */
export function DeltaChip({ value, unit = "", lowerIsBetter = false }: { value: number; unit?: string; lowerIsBetter?: boolean }) {
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±";
  const good = lowerIsBetter ? value < 0 : value > 0;
  const bad = lowerIsBetter ? value > 0 : value < 0;
  return (
    <span
      className={cn(
        "tabular inline-flex h-6 items-center gap-1 rounded-full px-2 text-caption font-bold",
        good && "bg-success-soft text-success",
        bad && "bg-danger-soft text-danger",
        value === 0 && "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {sign}
      {Math.abs(value)}
      {unit}
      <span className="sr-only">{value > 0 ? "increase" : value < 0 ? "decrease" : "no change"}{good ? ", better" : bad ? ", worse" : ""}</span>
    </span>
  );
}
