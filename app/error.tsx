"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Route-level error boundary: what happened + what to do + retry (styling.md §9.9). */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error); // Step 8: report to Sentry
  }, [error]);
  return (
    <div className="grid min-h-[60dvh] place-items-center px-4">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-danger-soft text-danger"><TriangleAlert className="size-6" aria-hidden /></span>
        <h1 className="text-h2-m md:text-h2">Something went wrong</h1>
        <p className="text-body text-muted-foreground">
          This page didn&apos;t load properly. Your test answers are saved. Try again, and if it keeps happening, send us feedback.
        </p>
        {error.digest && <p className="tabular text-caption text-muted-foreground">Reference: {error.digest}</p>}
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
