import katex from "katex";

const MATH = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

/** Returns the first KaTeX parse error in a string, or null. */
export function katexError(text: string): string | null {
  for (const part of text.match(MATH) ?? []) {
    const display = part.startsWith("$$");
    const tex = display ? part.slice(2, -2) : part.slice(1, -1);
    try {
      katex.renderToString(tex, { throwOnError: true, displayMode: display });
    } catch (e) {
      return e instanceof Error ? e.message.replace(/^KaTeX parse error: /, "") : "Invalid maths";
    }
  }
  // An odd number of $ means one was left open, so the maths would show as plain text.
  return (text.replace(/\\\$/g, "").match(/\$/g)?.length ?? 0) % 2 ? "A $ is missing its pair" : null;
}
