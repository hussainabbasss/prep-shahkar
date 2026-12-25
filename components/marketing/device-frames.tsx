import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import { ScaledFrame } from "./scaled-frame";

/** Browser window frame around a scaled mini-UI. `label` describes the mockup for screen readers. */
export function BrowserFrame({
  url,
  label,
  width = 1100,
  height = 660,
  children,
  className,
}: {
  url: string;
  label: string;
  width?: number;
  height?: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <figure role="img" aria-label={label} className={cn("overflow-hidden rounded-xl border bg-card shadow-lg", className)}>
      <div className="flex h-9 items-center gap-3 border-b bg-muted px-3 md:h-10 md:px-4" aria-hidden>
        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />)}
        </span>
        <span className="mx-auto flex h-6 max-w-[60%] min-w-0 items-center gap-1.5 rounded-full bg-card px-3 text-caption text-muted-foreground md:h-7">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{url}</span>
        </span>
        <span className="w-[42px]" />
      </div>
      <ScaledFrame width={width} height={height} className="bg-background">{children}</ScaledFrame>
    </figure>
  );
}

/** Phone frame around a scaled mini-UI (design size 360 × 740, status bar included). */
export function PhoneFrame({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <figure
      role="img"
      aria-label={label}
      className={cn("relative overflow-hidden rounded-[2.5rem] border-[8px] border-neutral-900 bg-background shadow-lg ring-1 ring-border dark:border-neutral-800", className)}
    >
      <ScaledFrame width={360} height={740}>
        {/* Status bar + notch live inside the scaled design, so they stay in proportion at any size */}
        <div className="flex h-full flex-col">
          <div className="flex h-12 shrink-0 items-center justify-center">
            <span className="h-7 w-32 rounded-full bg-neutral-900 dark:bg-neutral-800" />
          </div>
          <div className="min-h-0 flex-1">{children}</div>
        </div>
      </ScaledFrame>
    </figure>
  );
}
