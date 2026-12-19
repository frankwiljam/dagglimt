const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export function activityStatus(
  lastInfoAddedAt: string | null,
  now = Date.now(),
): "empty" | "recent" | "stale" {
  if (!lastInfoAddedAt || !Number.isFinite(Date.parse(lastInfoAddedAt))) {
    return "empty";
  }
  return now - Date.parse(lastInfoAddedAt) > WEEK_MS ? "stale" : "recent";
}
export function activityDate(timestamp: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Helsinki",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}
