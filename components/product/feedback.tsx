import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Empty state and inline alert: styling.md §9.8–9.9. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-h4">{title}</p>
        {description && <p className="text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

const tones = {
  info: { bar: "bg-info", bg: "bg-info-soft", fg: "text-info", icon: Info },
  success: { bar: "bg-success", bg: "bg-success-soft", fg: "text-success", icon: CircleCheck },
  warning: { bar: "bg-amber-400", bg: "bg-warning-soft", fg: "text-warning", icon: TriangleAlert },
  danger: { bar: "bg-danger", bg: "bg-danger-soft", fg: "text-danger", icon: CircleAlert },
} as const;

export function InlineAlert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof tones;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  const Icon = t.icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("relative flex gap-3 overflow-hidden rounded-md py-3 pr-4 pl-5", t.bg, className)}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", t.bar)} aria-hidden />
      <Icon className={cn("mt-0.5 size-5 shrink-0", t.fg)} aria-hidden />
      <div className="flex flex-1 flex-col gap-1">
        <p className={cn("text-body-sm font-bold", t.fg)}>{title}</p>
        {children && <div className="text-body-sm text-foreground">{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
