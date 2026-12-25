"use client";

import { Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Exam timer: styling.md §9.5. Display only; the server owns the deadline.
 * Amber at <= 10 min, red at <= 2 min. Screen readers hear 10/5/2/1 minute warnings, never every second.
 */
export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

const ANNOUNCE_AT = [600, 300, 120, 60];

export function Timer({
  deadline,
  onExpire,
  className,
  compact = false,
}: {
  deadline: number; // epoch ms
  onExpire?: () => void;
  className?: string;
  compact?: boolean;
}) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const announced = useRef(new Set<number>());
  const expired = useRef(false);

  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(left);
      for (const t of ANNOUNCE_AT) {
        if (left <= t && left > t - 5 && !announced.current.has(t)) {
          announced.current.add(t);
          setAnnouncement(`${t / 60} minute${t === 60 ? "" : "s"} left`);
        }
      }
      if (left === 0 && !expired.current) {
        expired.current = true;
        onExpire?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, onExpire]);

  const state = remaining === null || remaining > 600 ? "normal" : remaining > 120 ? "warn" : "critical";

  return (
    <div
      role="timer"
      aria-label="Time remaining"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border font-bold transition-colors duration-200",
        compact ? "h-9 px-3 text-body-sm" : "h-10 px-4 text-body",
        state === "normal" && "border-border bg-muted text-foreground",
        state === "warn" && "border-amber-400 bg-timer-warn-bg text-timer-warn-fg",
        state === "critical" && "border-danger bg-danger text-white",
        className,
      )}
    >
      <Clock className={compact ? "size-4" : "size-4.5"} aria-hidden />
      <span className="tabular">{remaining === null ? "--:--:--" : formatDuration(remaining)}</span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
