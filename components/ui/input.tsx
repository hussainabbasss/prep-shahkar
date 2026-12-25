import * as React from "react";
import { cn } from "@/lib/utils";

/** Form fields: styling.md §9.2. 44px tall, 16px text (stops iOS zoom). */
export const fieldClasses =
  "w-full min-w-0 rounded-md border border-input bg-card px-4 text-body text-foreground transition-[border-color,box-shadow] duration-120 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-danger/20";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClasses, "h-11", className)}
      {...props}
    />
  );
}

export { Input };
