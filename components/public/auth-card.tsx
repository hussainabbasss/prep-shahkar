import { cn } from "@/lib/utils";

/** Centred card used by login, password, pending and status pages. */
export function AuthCard({
  title,
  description,
  icon,
  children,
  footer,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12 md:py-20">
      <div className={cn("flex flex-col gap-6 rounded-xl border bg-card p-6 shadow-sm md:p-8", className)}>
        <div className="flex flex-col gap-3">
          {icon}
          <h1 className="text-h2-m md:text-h2">{title}</h1>
          {description && <div className="text-body text-muted-foreground">{description}</div>}
        </div>
        {children}
      </div>
      {footer && <div className="text-center text-body-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

export function StatusIcon({ tone, children }: { tone: "info" | "success" | "warning" | "danger" | "neutral"; children: React.ReactNode }) {
  const map = {
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-muted text-muted-foreground",
  };
  return <span className={cn("grid size-12 place-items-center rounded-full [&_svg]:size-6", map[tone])}>{children}</span>;
}
