import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge must know our custom type-scale tokens (app/globals.css), otherwise it treats
 * `text-body-sm` as a colour and silently drops real colour classes like `text-primary-foreground`.
 */
const fontSizes = [
  "display", "h1", "h2", "h3", "h4", "question", "passage", "body", "body-sm", "caption", "overline", "button", "micro", "hero", "hero-m", "lead",
  "display-m", "h1-m", "h2-m", "h3-m", "question-m", "passage-m",
];

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: fontSizes }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
