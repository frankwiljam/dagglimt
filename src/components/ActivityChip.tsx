import { Clock } from "lucide-react";
import { activityDate, activityStatus } from "../lib/activity";
interface Props {
  lastInfoAddedAt: string | null;
  lastInfoAddedBy: string | null;
  loaded: boolean;
  unavailable: boolean;
  now: number;
}
export function ActivityChip({
  lastInfoAddedAt,
  lastInfoAddedBy,
  loaded,
  unavailable,
  now,
}: Props) {
  const status = activityStatus(lastInfoAddedAt, now);
  let text = "Ingen info ännu";
  let title = "Ingen information har lagts till i kalendern ännu.";
  if (unavailable) {
    text = "Status saknas";
    title = "Kunde inte hämta när information senast lades till.";
  } else if (!loaded) {
    text = "Hämtar…";
    title = "Hämtar senaste tillägget.";
  } else if (lastInfoAddedAt && status !== "empty") {
    text = `Senast tillagt ${activityDate(lastInfoAddedAt)}`;
    title =
      status === "stale"
        ? "Mer än en vecka sedan information lades till."
        : "Information har lagts till under den senaste veckan.";
  }
  const color = loaded && !unavailable ? status : "empty";
  return (
    <span className={`activity-chip activity-chip--${color}`} title={title} role="status">
      <Clock size={13} aria-hidden="true" />
      {lastInfoAddedAt && loaded && !unavailable && status !== "empty" ? (
        <span>
          Senast tillagt{" "}
          <time dateTime={lastInfoAddedAt}>{activityDate(lastInfoAddedAt)}</time> ·{" "}
          {lastInfoAddedBy || "Okänd person"}
        </span>
      ) : (
        text
      )}
    </span>
  );
}
