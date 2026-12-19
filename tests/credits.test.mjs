import assert from "node:assert/strict";
import test from "node:test";
import { createCreditService, readCosts } from "../packages/credit-chip/src/server.js";

const report = (value, extra = {}) => {
  return new Response(
    JSON.stringify({
      data: [{ results: [{ amount: { value, currency: "usd" } }] }],
      has_more: false,
      ...extra,
    }),
    { status: 200 },
  );
};
function fixture(options = {}) {
  let state = null;
  let time = Date.parse("2026-11-30T12:00:00Z");
  let total = 3;
  let failing = false;
  let calls = 0;
  const dependencies = {
    adminKey: "mock-admin-secret",
    now: () => {
      return time;
    },
    loadState: () => {
      return state;
    },
    saveState: (value) => {
      state = structuredClone(value);
    },
    fetchImpl: async (url, request) => {
      calls++;
      assert.equal(request.headers.Authorization, "Bearer mock-admin-secret");
      assert.equal(url.origin, "https://api.openai.com");
      if (failing) {
        throw new Error("mock-admin-secret provider failure");
      }
      return report(total);
    },
    ...options,
  };
  return {
    service: createCreditService(dependencies),
    reopen: () => {
      return createCreditService(dependencies);
    },
    advance: () => {
      time += 16 * 60 * 1000;
    },
    setTotal: (value) => {
      total = value;
    },
    fail: () => {
      failing = true;
    },
    calls: () => {
      return calls;
    },
    state: () => {
      return state;
    },
  };
}

test("credit setup requires an admin connection and a baseline; no fictional balance", async () => {
  const missing = fixture({ adminKey: "" });
  const status = await missing.service.getStatus();
  assert.equal(status.status, "missing_key");
  assert.equal(status.estimatedBalance, null);
  assert.equal(missing.calls(), 0);
  await assert.rejects(missing.service.setBalance(20), /konfigureras/);
  const configured = fixture();
  assert.equal((await configured.service.getStatus()).status, "needs_balance");
  assert.equal(configured.calls(), 1);
  for (const amount of ["20", -1, NaN, Infinity, 1000001, null]) {
    await assert.rejects(configured.service.setBalance(amount), /giltigt saldo/);
  }
  assert.equal(configured.calls(), 1);
});

test("estimate subtracts only new reported organization costs, caches reads and persists", async () => {
  const f = fixture();
  assert.equal((await f.service.setBalance(20)).estimatedBalance, 20);
  f.setTotal(7.25);
  assert.equal((await f.service.getStatus()).estimatedBalance, 20);
  assert.equal(f.calls(), 1);
  f.advance();
  const statuses = await Promise.all([f.service.getStatus(), f.service.getStatus()]);
  assert.equal(statuses[0].estimatedBalance, 15.75);
  assert.equal(f.calls(), 2);
  assert.equal((await f.reopen().getStatus()).estimatedBalance, 15.75);
  assert.equal((await f.service.setBalance(30)).estimatedBalance, 30);
  f.advance();
  f.setTotal(9.25);
  assert.equal((await f.service.getStatus()).estimatedBalance, 28);
  assert.ok(!JSON.stringify(f.state()).includes("mock-admin-secret"));
});

test("outages keep last good estimate visibly stale, never expose keys, and failed reset preserves baseline", async () => {
  const f = fixture();
  await f.service.setBalance(10);
  const before = structuredClone(f.state());
  f.advance();
  f.fail();
  const status = await f.service.getStatus();
  assert.equal(status.status, "stale");
  assert.equal(status.estimatedBalance, 10);
  assert.equal(status.updatedAt, before.recordedAt);
  assert.ok(!JSON.stringify(status).includes("mock-admin-secret"));
  await assert.rejects(f.service.setBalance(50), /kunde inte hämtas/);
  assert.deepEqual(f.state(), before);
});

test("cost pagination sums every page and rejects incomplete/non-USD reports", async () => {
  let calls = 0;
  const total = await readCosts({
    adminKey: "fake",
    startTime: 10,
    endTime: 20,
    fetchImpl: async (url) => {
      calls++;
      assert.equal(url.searchParams.get("start_time"), "10");
      assert.equal(url.searchParams.get("end_time"), "20");
      if (calls === 1) {
        return report(2, { has_more: true, next_page: "second" });
      }
      assert.equal(url.searchParams.get("page"), "second");
      return report(3.5);
    },
  });
  assert.equal(total, 5.5);
  for (const body of [
    { data: [], has_more: true, next_page: null },
    { data: [{ results: [{ amount: { value: 5, currency: "eur" } }] }], has_more: false },
    {
      data: [{ results: [{ amount: { value: "5", currency: "usd" } }] }],
      has_more: false,
    },
  ]) {
    await assert.rejects(
      readCosts({
        adminKey: "fake",
        startTime: 10,
        endTime: 20,
        fetchImpl: async () => {
          return new Response(JSON.stringify(body));
        },
      }),
    );
  }
  await assert.rejects(
    readCosts({
      adminKey: "fake",
      startTime: 10,
      endTime: 20,
      fetchImpl: async () => {
        return new Response("fake-secret", { status: 403 });
      },
    }),
    /adminnyckel saknar åtkomst/,
  );
});
