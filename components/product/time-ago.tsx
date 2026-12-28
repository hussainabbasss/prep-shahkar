import { timeAgo } from "@/lib/format";

/** "5 min ago". The label can tick over between the server and the browser, which React would report as an error. */
export function TimeAgo({ iso }: { iso: string }) {
  return <time dateTime={iso} suppressHydrationWarning>{timeAgo(iso)}</time>;
}
