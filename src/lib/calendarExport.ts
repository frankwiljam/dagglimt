import type { CalendarEvent } from "../types/calendar";

export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function weekStart(date: string): string {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
  return shiftDate(date, 1 - weekday);
}

function eventRange(event: CalendarEvent) {
  const date = event.date.replaceAll("-", "");
  if (event.allDay || !event.startTime) {
    return {
      allDay: true,
      start: date,
      end: shiftDate(event.date, 1).replaceAll("-", ""),
    };
  }
  const start = `${date}T${event.startTime.replace(":", "")}00`;
  // A missing end time defaults to one hour; the exported notes make this explicit.
  const end = new Date(`${event.date}T${event.endTime || event.startTime}:00Z`);
  if (!event.endTime) {
    end.setUTCHours(end.getUTCHours() + 1);
  } else if (event.endTime <= event.startTime) {
    end.setUTCDate(end.getUTCDate() + 1);
  }
  return {
    allDay: false,
    start,
    end: end.toISOString().replace(/[-:]/g, "").slice(0, 15),
  };
}

function description(event: CalendarEvent): string {
  return [
    event.details,
    event.participants.length &&
      `Gäller: ${
        ["Alex", "Kim", "Robin", "Sam"].every((person) => {
          return event.participants.includes(person);
        })
          ? "Hela familjen"
          : event.participants.join(", ")
      }`,
    event.bringItems.length && `Ta med: ${event.bringItems.join(", ")}`,
    !event.allDay && !event.startTime && "Tid saknas i Dagglimt. Exporterad som heldag.",
    !event.allDay &&
      event.startTime &&
      !event.endTime &&
      "Sluttid saknas i Dagglimt. Exporterad med en timmes längd.",
    "Från Dagglimt. Ändringar synkas inte automatiskt.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function googleCalendarUrl(event: CalendarEvent): string {
  const range = eventRange(event);
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${range.start}/${range.end}`,
    ctz: "Europe/Helsinki",
    details: description(event),
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let output = "",
    bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += character;
    bytes += size;
  }
  return output;
}

export function calendarFile(events: CalendarEvent[], now = new Date()): string {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dagglimt//Calendar Export//SV",
    "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Helsinki",
    "BEGIN:DAYLIGHT",
    "DTSTART:19810329T030000",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0300",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "DTSTART:19961027T040000",
    "TZOFFSETFROM:+0300",
    "TZOFFSETTO:+0200",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "END:STANDARD",
    "END:VTIMEZONE",
  ];
  for (const event of events) {
    const range = eventRange(event);
    const parameter = range.allDay ? ";VALUE=DATE" : ";TZID=Europe/Helsinki";
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeText(event.id)}@dagglimt`,
      `DTSTAMP:${stamp}`,
      `DTSTART${parameter}:${range.start}`,
      `DTEND${parameter}:${range.end}`,
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(description(event))}`,
      `LOCATION:${escapeText(event.location)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
