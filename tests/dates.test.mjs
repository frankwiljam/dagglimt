import assert from "node:assert/strict";
import test from "node:test";
import { currentAge, isoWeekNumber } from "../src/lib/dates.ts";

test("ISO week numbers continue across months", () => {
  for (const [date, expected] of [
    ["2026-11-30", 49],
    ["2026-12-01", 49],
    ["2026-12-06", 49],
    ["2026-12-07", 50],
    ["2026-12-14", 51],
    ["2026-12-21", 52],
  ]) {
    assert.equal(isoWeekNumber(date), expected, date);
  }
});

test("ISO week-years handle January, week 53 and late December", () => {
  for (const [date, expected] of [
    ["2026-01-01", 1],
    ["2026-12-28", 53],
    ["2027-01-01", 53],
    ["2027-01-03", 53],
    ["2027-01-04", 1],
    ["2024-12-30", 1],
    ["2024-02-29", 9],
    ["2026-03-29", 13],
    ["2026-03-30", 14],
  ]) {
    assert.equal(isoWeekNumber(date), expected, date);
  }
});

test("birthday list and draft use completed years", () => {
  assert.equal(currentAge("1986-12-14", "2026-12-13"), 39);
  assert.equal(currentAge("1986-12-14", "2026-12-14"), 40);
  assert.equal(currentAge("1986-12-14", "2026-12-15"), 40);
  assert.equal(currentAge("1986-12-14", "2027-01-01"), 40);
  assert.equal(currentAge("2026-12-14", "2026-12-14"), 0);
  assert.equal(currentAge("2000-02-29", "2026-02-28"), 26);
  assert.equal(currentAge("2000-02-29", "2028-02-28"), 27);
  for (const date of ["", "2026-12-15", "2025-02-29", "2026-05-", "0000-01-01"]) {
    assert.equal(currentAge(date, "2026-12-14"), null);
  }
});
