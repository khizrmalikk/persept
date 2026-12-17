// Percy and Khizr both live in Dubai, so "today" means the date in Asia/Dubai —
// not the server's UTC day. Used to pick briefs/<today>.md and diary/<today>.md.

const DUBAI = "Asia/Dubai";

// YYYY-MM-DD for the given instant in Dubai (defaults to now). en-CA formats as
// ISO-style YYYY-MM-DD.
export function todayInDubai(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DUBAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "2026-12-16" → "16 Dec" for compact badges. Returns the input unchanged if it is
// not a YYYY-MM-DD string.
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const mi = Number(m[2]) - 1;
  if (mi < 0 || mi > 11) return iso;
  return `${Number(m[3])} ${MONTHS[mi]}`;
}

// "3 minutes ago" / "2 hours ago" / "yesterday" style, for "Updated N ago". Falls
// back to a Dubai date string for anything older than a week or unparseable.
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const ms = now.getTime() - then.getTime();
  if (!iso || Number.isNaN(ms)) return "";
  const mins = Math.round(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days <= 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return todayInDubai(then);
}
