import { CircleAlert } from "lucide-react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Label above, helper below, error with icon (styling.md §9.2). */
export function Field({
  id,
  label,
  required,
  helper,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  required?: boolean;
  helper?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id} className="text-body-sm font-semibold">
        {label}
        {required && <span className="font-normal text-muted-foreground"> (required)</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-caption text-danger">
          <CircleAlert className="size-4" aria-hidden /> {error}
        </p>
      ) : helper ? (
        <p id={`${id}-helper`} className="text-caption text-muted-foreground">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
