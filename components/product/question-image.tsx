import { cn } from "@/lib/utils";

/** A figure in a question or explanation. Always on white, because figures are drawn for paper. */
export function QuestionImage({ src, alt = "Figure for this question", className }: { src?: string; alt?: string; className?: string }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element -- signed links change on every load, so the image optimiser can't cache them
  return <img src={src} alt={alt} className={cn("h-auto max-h-96 w-auto max-w-full self-start rounded-md border bg-white object-contain p-2", className)} />;
}
