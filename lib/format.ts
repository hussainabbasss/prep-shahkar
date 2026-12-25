/** Formatting rules from styling.md §14. */
const TZ = "Asia/Karachi";

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }) : "—";

export const formatShortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: TZ }) : "—";

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).replace(" ", " ").toLowerCase();

export const formatDateTime = (iso: string | null | undefined) => (iso ? `${formatShortDate(iso)}, ${formatTime(iso)}` : "—");

export const formatMoney = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** "2 h 45 min", "12 min", "45 s" */
export function formatMinutes(totalSeconds: number) {
  const s = Math.round(totalSeconds);
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function timeAgo(iso: string, now = new Date()) {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  const d = Math.floor(diff / 86400);
  if (d < 30) return d === 1 ? "yesterday" : `${d} days ago`;
  return formatShortDate(iso);
}

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
