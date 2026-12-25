"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { PaletteCell, type CellState } from "./palette-cell";

type Filter = "all" | "unanswered" | "marked";

export function QuestionPalette({
  cells,
  current,
  onJump,
  showHints = true,
  sections,
}: {
  cells: CellState[];
  current: number; // 0-based
  onJump: (index: number) => void;
  showHints?: boolean;
  sections?: { label: string; start: number; end: number }[];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const counts = useMemo(() => {
    const answered = cells.filter((c) => c === "answered" || c === "answered-marked").length;
    const marked = cells.filter((c) => c === "marked" || c === "answered-marked").length;
    return { answered, marked, left: cells.length - answered };
  }, [cells]);

  const visible = (state: CellState) =>
    filter === "all" ||
    (filter === "unanswered" && (state === "unanswered" || state === "marked")) ||
    (filter === "marked" && (state === "marked" || state === "answered-marked"));

  const groups = sections ?? [{ label: "", start: 0, end: cells.length }];

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Filter questions" className="flex gap-2">
        {(["all", "unanswered", "marked"] as Filter[]).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "h-8 rounded-full px-3 text-caption font-semibold capitalize transition-colors",
              filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <div key={g.label || "all"} className="flex flex-col gap-2">
          {g.label && <p className="text-overline uppercase text-muted-foreground">{g.label}</p>}
          <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
            {cells.slice(g.start, g.end).map((state, i) => {
              const index = g.start + i;
              if (!visible(state)) return null;
              return (
                <PaletteCell
                  key={index}
                  number={index + 1}
                  state={state}
                  current={index === current}
                  onClick={() => onJump(index)}
                />
              );
            })}
          </div>
        </div>
      ))}

      <div className="flex flex-col gap-1 border-t pt-3">
        <p className="tabular text-caption text-foreground">
          {counts.answered} answered · {counts.marked} marked · {counts.left} left
        </p>
        {showHints && (
          <p className="hidden text-caption text-muted-foreground [@media(hover:hover)]:block">
            Keys: <Kbd>A</Kbd>–<Kbd>D</Kbd> select · <Kbd>←</Kbd> <Kbd>→</Kbd> move · <Kbd>M</Kbd> mark
          </p>
        )}
      </div>
      <Legend />
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid min-w-5 place-items-center rounded-xs border border-input bg-card px-1 font-sans text-micro font-bold">
      {children}
    </kbd>
  );
}

function Legend() {
  const items: [CellState, string][] = [
    ["answered", "Answered"],
    ["unanswered", "Not answered"],
    ["marked", "Marked"],
    ["answered-marked", "Answered + marked"],
  ];
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-2" aria-label="Legend">
      {items.map(([s, label]) => (
        <li key={s} className="flex items-center gap-2 text-caption text-muted-foreground">
          <span className="pointer-events-none scale-75" aria-hidden>
            <PaletteCell number={1} state={s} size="sm" decorative />
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
