import {
  CircleCheck,
  CircleMinus,
  CirclePause,
  CircleX,
  Clock3,
  Circle,
  TriangleIcon,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { AccountStatus, Difficulty, PredictorBand, FlagStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Status badges: styling.md §9.6. Icon + label, never colour alone (R6). */
export function StatusBadge({ status }: { status: AccountStatus | "unpaid" }) {
  const map = {
    unpaid: { tone: "neutral", icon: Wallet, label: "Not paid" },
    pending: { tone: "warning", icon: Clock3, label: "Pending" },
    approved: { tone: "success", icon: CircleCheck, label: "Approved" },
    rejected: { tone: "danger", icon: CircleX, label: "Rejected" },
    suspended: { tone: "strong", icon: CirclePause, label: "Suspended" },
    expired: { tone: "neutral", icon: CircleMinus, label: "Expired" },
  } as const;
  const { tone, icon: Icon, label } = map[status];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}

export function PredictorBadge({ band, className }: { band: PredictorBand; className?: string }) {
  const map = {
    safe: { tone: "success", label: "Safe", icon: <TriangleIcon className="fill-current" aria-hidden /> },
    borderline: { tone: "warning", label: "Borderline", icon: <Circle className="fill-current" aria-hidden /> },
    below: { tone: "danger", label: "Below", icon: <TriangleIcon className="rotate-180 fill-current" aria-hidden /> },
  } as const;
  const { tone, label, icon } = map[band];
  return (
    <Badge tone={tone} className={className}>
      {icon} {label}
    </Badge>
  );
}

export function FlagStatusBadge({ status }: { status: FlagStatus }) {
  const map = {
    open: { tone: "info", label: "Open" },
    under_review: { tone: "warning", label: "Under review" },
    fixed: { tone: "success", label: "Fixed" },
    no_change: { tone: "neutral", label: "No change needed" },
  } as const;
  const { tone, label } = map[status];
  return <Badge tone={tone} size="sm">{label}</Badge>;
}

/** Difficulty uses dots, not traffic-light colours, so it never clashes with right/wrong (§9.6). */
export function DifficultyDots({ level, showLabel = true }: { level: Difficulty; showLabel?: boolean }) {
  const n = level === "easy" ? 1 : level === "medium" ? 2 : 3;
  return (
    <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("size-1.5 rounded-full", i <= n ? "bg-primary dark:bg-navy-300" : "bg-neutral-200 dark:bg-neutral-700")}
          />
        ))}
      </span>
      <span className={cn("capitalize", !showLabel && "sr-only")}>{level}</span>
    </span>
  );
}
