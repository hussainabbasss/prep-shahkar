"use client";

import { CircleCheck, CircleX } from "lucide-react";

import { cn } from "@/lib/utils";
import type { OptionKey } from "@/lib/types";
import { MathText } from "./math-text";

/**
 * Answer option row: styling.md §9.3, the most important component in the product.
 * States never rely on colour alone (R6): correct / wrong rows carry an icon and a label.
 */
export type OptionState = "default" | "selected" | "correct" | "wrong" | "missed" | "disabled";

const row: Record<OptionState, string> = {
  default: "border border-input bg-card hover:bg-muted hover:border-neutral-300 dark:hover:border-neutral-600",
  selected: "border-2 border-primary bg-secondary dark:border-navy-300",
  correct: "border-2 border-success bg-success-soft",
  wrong: "border-2 border-danger bg-danger-soft",
  missed: "border-2 border-dashed border-success bg-card",
  disabled: "border border-border bg-card opacity-60",
};

const chip: Record<OptionState, string> = {
  default: "border-[1.5px] border-neutral-300 text-muted-foreground dark:border-neutral-600",
  selected: "bg-primary text-primary-foreground border-[1.5px] border-primary",
  correct: "bg-success text-white border-[1.5px] border-success dark:text-neutral-900",
  wrong: "bg-danger text-white border-[1.5px] border-danger dark:text-neutral-900",
  missed: "border-[1.5px] border-success text-success",
  disabled: "border-[1.5px] border-border text-muted-foreground",
};

export function AnswerOption({
  letter,
  text,
  state = "default",
  onSelect,
  readOnly = false,
  tabIndex,
}: {
  letter: OptionKey;
  text: string;
  state?: OptionState;
  onSelect?: () => void;
  readOnly?: boolean;
  tabIndex?: number;
}) {
  const checked = state === "selected" || state === "wrong" || state === "correct";
  const interactive = !readOnly && state !== "disabled";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-disabled={!interactive || undefined}
      tabIndex={tabIndex}
      onClick={interactive ? onSelect : undefined}
      className={cn(
        "group flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-3 text-left transition-[background-color,border-color,transform] duration-120 ease-out md:px-4",
        interactive ? "cursor-pointer active:scale-[0.99]" : "cursor-default",
        row[state],
      )}
    >
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-sm text-body-sm font-bold transition-colors duration-120",
          chip[state],
        )}
        aria-hidden
      >
        {letter}
      </span>
      <span className="sr-only">Option {letter}: </span>
      <MathText className="flex-1 text-question-m md:text-question">{text}</MathText>
      {state === "correct" && (
        <span className="flex items-center gap-1.5 text-caption font-bold text-success">
          Correct <CircleCheck className="size-5" aria-hidden />
        </span>
      )}
      {state === "wrong" && (
        <span className="flex items-center gap-1.5 text-caption font-bold text-danger">
          Your answer <CircleX className="size-5" aria-hidden />
        </span>
      )}
      {state === "missed" && (
        <span className="flex items-center gap-1.5 text-caption font-bold text-success">
          Correct answer <CircleCheck className="size-5" aria-hidden />
        </span>
      )}
    </button>
  );
}
