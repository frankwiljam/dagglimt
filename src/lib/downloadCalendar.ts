import { calendarFile } from "./calendarExport";
import type { CalendarEvent } from "../types/calendar";

export function downloadCalendar(events: CalendarEvent[], filename: string): void {
  const url = URL.createObjectURL(
    new Blob([calendarFile(events)], { type: "text/calendar;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
