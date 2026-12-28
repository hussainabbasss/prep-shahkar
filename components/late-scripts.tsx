import { Suspense } from "react";

/**
 * Wrap what a server-rendered public page returns. If the page's own scripts arrive after React starts, React can lose
 * its place, log error #418 and redraw the whole page; inside a boundary it waits for them instead. Wrap the result,
 * after any awaits, so the server still sends the whole page at once and notFound() still answers 404.
 */
export function LateScripts({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
