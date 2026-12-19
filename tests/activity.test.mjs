import assert from "node:assert/strict";
import test from "node:test";
import { activityStatus, activityDate } from "../src/lib/activity.ts";
test("activity turns red only after a full week and handles an empty calendar", () => {
  const added = "2026-11-23T10:00:00.000Z";
  const week = Date.parse("2026-11-30T10:00:00.000Z");
  assert.equal(activityStatus(null, week), "empty");
  assert.equal(activityStatus("invalid", week), "empty");
  assert.equal(activityStatus(added, week - 1), "recent");
  assert.equal(activityStatus(added, week), "recent");
  assert.equal(activityStatus(added, week + 1), "stale");
  assert.equal(activityDate("2026-11-30T23:30:00.000Z"), "2026-12-01 01:30");
});
