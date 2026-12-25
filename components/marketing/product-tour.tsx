"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BrowserFrame } from "./device-frames";
import { MockDashboard, MockPdf, MockResults, MockReview, MockTestScreen } from "./mockups";

const slides = [
  { key: "dashboard", tab: "Dashboard", title: "Know what to do next", caption: "Your next step, predicted standing and weakest topics on one screen.", path: "/app", Mock: MockDashboard },
  { key: "mock", tab: "Mock exam", title: "The real pattern, on any screen", caption: "One shared timer, a question palette, mark for review and keyboard shortcuts.", path: "/app/attempt", Mock: MockTestScreen },
  { key: "results", tab: "Results", title: "Scores that tell you something", caption: "Section scores, the cut-off for your program and your weakest topics first.", path: "/app/attempt/result", Mock: MockResults },
  { key: "review", tab: "Review", title: "A worked solution for every question", caption: "See your answer, the right one, and how to get there by hand.", path: "/app/attempt/review", Mock: MockReview },
  { key: "pdf", tab: "PDF export", title: "Revise from paper", caption: "Export your wrong and skipped questions with explanations.", path: "/app/attempt/export", Mock: MockPdf },
];

/** "See what you get": pill tabs, framed screen, prev/next, counter, caption. Arrow keys and swipe work. */
export function ProductTour() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);

  const go = (i: number, focus = false) => {
    const next = (i + slides.length) % slides.length;
    setDir(next > index || (index === slides.length - 1 && next === 0) ? 1 : -1);
    setIndex(next);
    if (focus) tabs.current[next]?.focus();
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1, true); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1, true); }
    if (e.key === "Home") { e.preventDefault(); go(0, true); }
    if (e.key === "End") { e.preventDefault(); go(slides.length - 1, true); }
  };

  const s = slides[index];

  return (
    <div className="flex flex-col items-center gap-8">
      <div role="tablist" aria-label="Product screens" className="-mx-4 flex max-w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:max-w-full sm:flex-wrap sm:justify-center sm:px-0">
        {slides.map((x, i) => (
          <button
            key={x.key}
            ref={(el) => { tabs.current[i] = el; }}
            role="tab"
            id={`tour-tab-${x.key}`}
            aria-selected={i === index}
            aria-controls="tour-panel"
            tabIndex={i === index ? 0 : -1}
            onClick={() => go(i)}
            onKeyDown={onTabKey}
            className={cn(
              "h-10 shrink-0 rounded-full border px-4 text-body-sm font-semibold whitespace-nowrap transition-colors duration-200",
              i === index ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground",
            )}
          >
            {x.tab}
          </button>
        ))}
      </div>

      <div
        id="tour-panel"
        role="tabpanel"
        aria-labelledby={`tour-tab-${s.key}`}
        className="w-full touch-pan-y"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
          start.current = null;
        }}
      >
        <div
          key={s.key}
          className={cn(
            "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300",
            dir === 1 ? "motion-safe:slide-in-from-right-6" : "motion-safe:slide-in-from-left-6",
          )}
        >
          <BrowserFrame url={`${site.domain}${s.path}`} label={`${s.tab} screen: ${s.caption}`}>
            <s.Mock />
          </BrowserFrame>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex max-w-xl flex-col gap-1 text-center sm:text-left" aria-live="polite">
          <p className="tabular text-overline uppercase text-muted-foreground">{String(index + 1).padStart(2, "0")} · {s.tab}</p>
          <p className="text-h4">{s.title}</p>
          <p className="text-body-sm text-muted-foreground">{s.caption}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="icon" aria-label="Previous screen" onClick={() => go(index - 1)}><ChevronLeft /></Button>
          <span className="tabular w-16 text-center text-body-sm font-semibold" aria-hidden>
            {String(index + 1).padStart(2, "0")} <span className="text-muted-foreground">/ {String(slides.length).padStart(2, "0")}</span>
          </span>
          <Button variant="secondary" size="icon" aria-label="Next screen" onClick={() => go(index + 1)}><ChevronRight /></Button>
        </div>
      </div>
    </div>
  );
}
