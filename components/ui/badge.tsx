import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Badges: styling.md §9.6. Always pair colour with an icon or label (R6). */
const badgeVariants = cva(
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-caption font-bold whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-foreground",
        info: "bg-info-soft text-info",
        success: "bg-success-soft text-success",
        danger: "bg-danger-soft text-danger",
        warning: "bg-warning-soft text-warning",
        strong: "bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900",
        outline: "border border-input bg-transparent text-muted-foreground",
      },
      size: {
        sm: "h-6 px-2.5",
        md: "",
      },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  },
);

function Badge({
  className,
  tone,
  size,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
