import assert from "node:assert/strict";
import test from "node:test";
import {
  calendarFile,
  googleCalendarUrl,
  weekStart,
  shiftDate,
} from "../src/lib/calendarExport.ts";
const event = {
  id: "sample",
  title: "Utflykt åäö",
  details: "Rad 1\nRad 2; test, \\",
  date: "2026-12-31",
  startTime: "23:30",
  endTime: "00:30",
  allDay: false,
  child: "Barn",
  responsible: "Vuxen",
  participants: [],
  bringItems: ["Matsäck"],
  location: "Parken",
};
test("Google template preserves Helsinki times, overnight dates and packing notes", () => {
  const url = new URL(googleCalendarUrl(event));
  assert.equal(url.origin, "https://calendar.google.com");
  assert.equal(url.searchParams.get("dates"), "20261231T233000/20270101T003000");
  assert.equal(url.searchParams.get("ctz"), "Europe/Helsinki");
  assert.match(url.searchParams.get("details"), /Ta med: Matsäck/);
});
test("all-day and unspecified times have exclusive next-day end", () => {
  for (const e of [
    { ...event, allDay: true },
    { ...event, startTime: "" },
  ]) {
    assert.match(
      calendarFile([e]),
      /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/,
    );
  }
  assert.match(
    calendarFile([{ ...event, endTime: "" }]),
    /DTEND;TZID=Europe\/Helsinki:20270101T003000/,
  );
});
test("ICS escapes content, folds UTF-8 safely and retains stable IDs and timezone rules", () => {
  const file = calendarFile([{ ...event, title: "å😀".repeat(100) }]);
  for (const line of file.split("\r\n")) {
    assert.ok(Buffer.byteLength(line) <= 75);
  }
  const unfolded = file.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("SUMMARY:" + "å😀".repeat(100)));
  assert.ok(unfolded.includes("Rad 1\\nRad 2\\; test\\, \\\\"));
  assert.match(file, /UID:sample@dagglimt/);
  assert.match(file, /BEGIN:VTIMEZONE/);
  assert.match(file, /TZOFFSETTO:\+0300/);
  assert.match(file, /TZOFFSETTO:\+0200/);
});
test("week export starts Monday even for partial visible week and year boundary", () => {
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(shiftDate(weekStart("2027-01-03"), 6), "2027-01-03");
  assert.equal(weekStart("2026-03-29"), "2026-03-23");
});
