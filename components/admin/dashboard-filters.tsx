"use client";

import { useState } from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { FilterSelect } from "./toolbar";

const RANGES = [["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All time"]];

/** The filters live in the address, so a filtered dashboard can be bookmarked. */
export function DashboardFilters({ range, round }: { range: string; round: string }) {
  // A full page load on purpose: with router.replace the new figures arrived but often never appeared (Next 15.5).
  const [chosen, setChosen] = useState({ range, round });
  const pending = chosen.range !== range || chosen.round !== round;
  const go = (next: { range?: string; round?: string }) => {
    const to = { ...chosen, ...next };
    setChosen(to);
    window.location.assign(`/admin?${new URLSearchParams(to)}`);
  };
  return (
    <div className={cn("flex flex-col gap-3 transition-opacity sm:flex-row sm:items-center", pending && "opacity-60")} aria-busy={pending}>
      <ToggleGroup type="single" value={chosen.range} onValueChange={(v) => v && go({ range: v })} aria-label="Date range" className="rounded-md border bg-card p-1">
        {RANGES.map(([v, l]) => (
          <ToggleGroupItem key={v} value={v} className="h-9 px-3 text-body-sm font-semibold data-[state=on]:bg-secondary data-[state=on]:text-secondary-foreground">
            {l}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <FilterSelect label="Round" value={chosen.round} onChange={(v) => go({ round: v })} options={["1", "2", "3"].map((r) => ({ value: r, label: `Round ${r}` }))} />
    </div>
  );
}
