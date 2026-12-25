import katex from "katex";
import "katex/dist/katex.min.css";

import { cn } from "@/lib/utils";

/**
 * Renders text containing KaTeX: inline `$...$` and display `$$...$$` (styling.md §4).
 * Server-safe. Bad LaTeX renders in red instead of crashing (the editor validates before save).
 */
const PATTERN = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

export function MathText({
  children,
  className,
  as: Comp = "span",
}: {
  children: string;
  className?: string;
  as?: "span" | "div" | "p";
}) {
  const parts = children.split(PATTERN).filter(Boolean);
  return (
    <Comp className={cn(className)}>
      {parts.map((part, i) => {
        const display = part.startsWith("$$") && part.endsWith("$$");
        const inline = !display && part.startsWith("$") && part.endsWith("$") && part.length > 2;
        if (!display && !inline) return <span key={i}>{part}</span>;
        const tex = display ? part.slice(2, -2) : part.slice(1, -1);
        const html = katex.renderToString(tex, {
          displayMode: display,
          throwOnError: false,
          output: "htmlAndMathml",
        });
        return display ? (
          <span key={i} className="block" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
        );
      })}
    </Comp>
  );
}
