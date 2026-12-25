import { cn } from "@/lib/utils";

/** Question palette cell: styling.md §3.3 and §9.4. Marked states always show the bookmark glyph (R6). */
export type CellState = "unanswered" | "answered" | "marked" | "answered-marked";

const styles: Record<CellState, string> = {
  unanswered: "bg-card border border-input text-foreground hover:bg-muted",
  answered: "bg-q-answered border border-q-answered text-white",
  marked: "bg-q-marked border border-q-marked text-neutral-900",
  "answered-marked": "bg-q-answered border border-q-answered text-white",
};

const labels: Record<CellState, string> = {
  unanswered: "not answered",
  answered: "answered",
  marked: "marked for review",
  "answered-marked": "answered and marked for review",
};

export function PaletteCell({
  number,
  state,
  current = false,
  onClick,
  size = "md",
  decorative = false,
}: {
  number: number;
  state: CellState;
  current?: boolean;
  onClick?: () => void;
  size?: "sm" | "md";
  /** Render as a non-interactive span (legends, mockups). */
  decorative?: boolean;
}) {
  const marked = state === "marked" || state === "answered-marked";
  const Comp = decorative ? "span" : "button";
  return (
    <Comp
      type={decorative ? undefined : "button"}
      onClick={decorative ? undefined : onClick}
      aria-current={!decorative && current ? "step" : undefined}
      aria-label={decorative ? undefined : `Question ${number}, ${labels[state]}${current ? ", current" : ""}`}
      className={cn(
        "tabular relative grid place-items-center rounded-sm text-body-sm font-bold transition-colors duration-120",
        size === "md" ? "size-10" : "size-9",
        styles[state],
        current && "outline-2 outline-offset-2 outline-ring",
      )}
    >
      {number}
      {marked && (
        <svg
          viewBox="0 0 10 12"
          className={cn(
            "absolute -top-1 right-0.5 h-3 w-2.5",
            state === "marked" ? "fill-navy-700" : "fill-amber-400",
          )}
          aria-hidden
        >
          <path d="M0 0h10v12L5 9 0 12z" className="stroke-white" strokeWidth="1" />
        </svg>
      )}
    </Comp>
  );
}
