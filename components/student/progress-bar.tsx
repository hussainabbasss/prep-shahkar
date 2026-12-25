import { cn } from "@/lib/utils";

/** Token-styled progress bar (shadcn's default uses primary/20 which is off-brand on dark). */
export function ProgressBar({ value, label, className, tone = "primary" }: { value: number; label: string; className?: string; tone?: "primary" | "success" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-200 ease-out", tone === "primary" ? "bg-primary dark:bg-navy-300" : "bg-success")}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}
