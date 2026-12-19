import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createApp } from "../server/app.js";

async function serve(t, options = {}) {
  const instance = createApp({ dbPath: ":memory:", ...options });
  const server = instance.app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const stop = async () => {
    await new Promise((resolve) => {
      server.close(resolve);
    });
    instance.close();
  };
  t.after(stop);
  const request = async (route, method = "GET", body, headers = {}) => {
    const response = await fetch(base + route, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      body: response.status === 204 ? null : await response.json(),
    };
  };
  return { request };
}

test("events preserve times, people and packlists across database reopen; settings persist", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "dagglimt-test-"));
  const dbPath = path.join(directory, "calendar.sqlite");
  const first = await serve(t, { dbPath });
  const created = await first.request("/api/events", "POST", {
    title: "Utflykt",
    date: "2026-12-03",
    startTime: "09:30",
    endTime: "11:00",
    participants: ["Sam", "Kim"],
    bringItems: ["Matsäck", "Reflexväst"],
    createdBy: "Kim",
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.startTime, "09:30");
  assert.equal(created.body.createdBy, "Kim");
  assert.deepEqual(created.body.bringItems, ["Matsäck", "Reflexväst"]);
  assert.equal(
    (
      await first.request("/api/settings", "PUT", {
        groups: { Sam: "Grupp A", Robin: "Grupp B" },
      })
    ).status,
    200,
  );
  const second = await serve(t, { dbPath });
  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });
  const listed = await second.request("/api/events?from=2026-12-01&days=28");
  assert.deepEqual(listed.body, [created.body]);
  assert.equal((await second.request("/api/settings")).body.groups.Sam, "Grupp A");
  assert.equal(
    (await second.request(`/api/events/${created.body.id}`, "DELETE")).status,
    204,
  );
  assert.equal(
    (await second.request(`/api/events/${created.body.id}`, "DELETE")).status,
    404,
  );
  assert.deepEqual((await first.request("/api/events?from=2026-12-01")).body, []);
});

test("invalid event and settings payloads return 400 without damaging stored data", async (t) => {
  const { request } = await serve(t);
  for (const payload of [
    { title: 3, date: "2026-12-03" },
    { title: "", date: "2026-12-03" },
    { title: "Test", date: "tomorrow" },
    { title: "Test", date: "2026-12-03", bringItems: "Not an array" },
  ]) {
    assert.equal((await request("/api/events", "POST", payload)).status, 400);
  }
  assert.equal((await request("/api/settings", "PUT", { groups: [] })).status, 400);
  assert.equal(
    (await request("/api/settings", "PUT", { groups: { Sam: 7 } })).status,
    400,
  );
  assert.equal((await request("/api/settings")).body.groups.Sam, "Grupp A");
});

test("missing AI credentials and empty extraction input are handled before provider calls", async (t) => {
  let calls = 0;
  const extract = async () => {
    calls++;
    return { events: [] };
  };
  const disabled = await serve(t, { extract });
  assert.deepEqual((await disabled.request("/api/health")).body, {
    ok: true,
    aiConfigured: false,
  });
  assert.equal(
    (await disabled.request("/api/extract", "POST", { text: "Utflykt" })).status,
    503,
  );
  const enabled = await serve(t, { apiKey: "test-only", extract });
  assert.equal(
    (await enabled.request("/api/extract", "POST", { text: " " })).status,
    400,
  );
  assert.equal((await enabled.request("/api/extract", "POST", { text: 17 })).status, 400);
  assert.equal(calls, 0);
  assert.deepEqual(
    (
      await enabled.request("/api/extract", "POST", {
        text: "Utflykt",
        submitter: "Kim",
      })
    ).body,
    { events: [] },
  );
  assert.equal(calls, 1);
});

test("provider errors do not expose credentials in response or logs", async (t) => {
  const logs = [];
  t.mock.method(console, "error", (...args) => {
    logs.push(args);
  });
  const secret = "test-secret-must-not-appear";
  const { request } = await serve(t, {
    apiKey: secret,
    extract: async () => {
      throw Object.assign(new Error(secret), { status: 401 });
    },
  });
  const result = await request("/api/extract", "POST", { text: "Utflykt" });
  assert.equal(result.status, 500);
  assert.ok(!JSON.stringify({ result, logs }).includes(secret));
  assert.deepEqual(logs, [["extract failed", { status: 401 }]]);
});

test("activity tracks additions outside the visible range and survives deletion", async (t) => {
  const { request } = await serve(t);
  assert.deepEqual((await request("/api/activity")).body, {
    lastInfoAddedAt: null,
    lastInfoAddedBy: null,
  });
  const created = await request("/api/events", "POST", {
    title: "Framtida händelse",
    createdBy: "Kim",
    date: "2030-01-01",
  });
  assert.equal(created.status, 201);
  assert.deepEqual((await request("/api/events?from=2026-12-01&days=28")).body, []);
  assert.deepEqual((await request("/api/activity")).body, {
    lastInfoAddedAt: created.body.createdAt,
    lastInfoAddedBy: "Kim",
  });
  await request(`/api/events/${created.body.id}`, "DELETE");
  assert.deepEqual((await request("/api/activity")).body, {
    lastInfoAddedAt: created.body.createdAt,
    lastInfoAddedBy: "Kim",
  });
});

test("activity is initialized from an existing database and persists after reopen", async (t) => {
  const { openDatabase } = await import("../server/database.js");
  const directory = await mkdtemp(path.join(os.tmpdir(), "dagglimt-upgrade-"));
  const dbPath = path.join(directory, "calendar.sqlite");
  const old = openDatabase(dbPath);
  old.db
    .prepare("INSERT INTO events(id,title,date,created_at) VALUES(?,?,?,?)")
    .run("legacy", "Existing event", "2026-12-01", "2026-11-20T12:00:00.000Z");
  old.db.exec("DROP TABLE app_metadata");
  old.db.close();
  const migrated = await serve(t, { dbPath });
  assert.deepEqual((await migrated.request("/api/activity")).body, {
    lastInfoAddedAt: "2026-11-20T12:00:00.000Z",
    lastInfoAddedBy: null,
  });
  const reopened = await serve(t, { dbPath });
  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });
  assert.deepEqual((await reopened.request("/api/activity")).body, {
    lastInfoAddedAt: "2026-11-20T12:00:00.000Z",
    lastInfoAddedBy: null,
  });
  assert.equal(
    (await reopened.request("/api/events?from=2026-12-01")).body[0].title,
    "Existing event",
  );
});

test("batch saving skips duplicates within a batch and repeated/concurrent requests", async (t) => {
  const { request } = await serve(t);
  const event = {
    title: "Biblioteksbesök",
    date: "2026-12-03",
    startTime: "09:30",
    child: "Sam",
    category: "dagis",
    confidence: "high",
    bringItems: ["Matsäck"],
  };
  const first = await request("/api/events/batch", "POST", {
    events: [event, { ...event, title: "  BIBLIOTEKSBESÖK!  ", createdBy: "Kim" }],
  });
  assert.equal(first.body.saved.length, 1);
  assert.equal(first.body.duplicates.length, 1);
  const activity = (await request("/api/activity")).body;
  const attempts = await Promise.all(
    Array.from({ length: 3 }, () => {
      return request("/api/events/batch", "POST", { events: [event] });
    }),
  );
  for (const attempt of attempts) {
    assert.equal(attempt.body.saved.length, 0);
    assert.equal(attempt.body.duplicates.length, 1);
  }
  assert.deepEqual((await request("/api/activity")).body, activity);
  assert.equal((await request("/api/events?from=2026-12-01")).body.length, 1);
  const direct = await request("/api/events", "POST", event);
  assert.equal(direct.status, 200);
  assert.equal(direct.body.duplicate, true);
});

test("possible duplicates and uncertain dates require review; distinct children/times can save", async (t) => {
  const { request } = await serve(t);
  const event = {
    title: "Utflykt biblioteket",
    date: "2026-12-03",
    startTime: "09:30",
    child: "Sam",
    category: "dagis",
    confidence: "high",
  };
  await request("/api/events/batch", "POST", { events: [event] });
  const changed = {
    ...event,
    title: "Utflykt till biblioteket",
    bringItems: ["Reflexväst"],
  };
  const possible = await request("/api/events/batch", "POST", { events: [changed] });
  assert.equal(possible.body.saved.length, 0);
  assert.equal(possible.body.review.length, 1);
  assert.match(possible.body.review[0].needsClarification, /Möjlig dublett/);
  const reviewed = await request("/api/events/batch", "POST", {
    events: possible.body.review,
    reviewed: true,
  });
  assert.equal(reviewed.body.saved.length, 1);
  const mixed = await request("/api/events/batch", "POST", {
    events: [
      { ...event, child: "Robin" },
      { ...event, startTime: "14:00" },
      { ...event, date: null },
      { ...event, date: "2026-02-30" },
      { ...event, title: "Osäker", confidence: "low" },
      { ...event, title: "Fråga", needsClarification: "Vilken grupp?" },
    ],
  });
  assert.equal(mixed.body.saved.length, 2);
  assert.equal(mixed.body.review.length, 4);
  const corrected = await request("/api/events/batch", "POST", {
    events: [{ ...event, title: "Rättad", date: "2026-12-04", confidence: "low" }],
    reviewed: true,
  });
  assert.equal(corrected.body.saved.length, 1);
});

test("invalid batch structure causes no writes", async (t) => {
  const { request } = await serve(t);
  const result = await request("/api/events/batch", "POST", {
    events: [
      { title: "Valid", date: "2026-12-03", confidence: "high" },
      { title: "Invalid", date: "2026-12-03", bringItems: 9 },
    ],
  });
  assert.equal(result.status, 400);
  assert.deepEqual((await request("/api/events?from=2026-12-01")).body, []);
});

test("batch transaction rolls back all inserts and activity if a write fails", async () => {
  const { openDatabase } = await import("../server/database.js");
  const { createEventSaver } = await import("../server/events/save.js");
  const store = openDatabase(":memory:");
  try {
    store.db.exec(
      "CREATE TRIGGER reject_test_event BEFORE INSERT ON events WHEN NEW.title='Reject' BEGIN SELECT RAISE(ABORT,'test failure'); END;",
    );
    const save = createEventSaver(store);
    assert.throws(() => {
      save(
        [
          { title: "Accept", date: "2026-12-03" },
          { title: "Reject", date: "2026-12-04" },
        ],
        { reviewed: true },
      );
    });
    assert.equal(store.db.prepare("SELECT COUNT(*) AS count FROM events").get().count, 0);
    assert.deepEqual(store.getActivity(), {
      lastInfoAddedAt: null,
      lastInfoAddedBy: null,
    });
  } finally {
    store.db.close();
  }
});

test("DOCX route passes only extracted text to the provider and rejects broken files first", async (t) => {
  const { docxFixture } = await import("./helpers/docx.mjs");
  const inputs = [];
  const { request } = await serve(t, {
    apiKey: "test-only",
    extract: async (input) => {
      inputs.push(input);
      return { events: [] };
    },
  });
  const response = await request("/api/extract", "POST", {
    text: "Extra sammanhang",
    submitter: "Kim",
    document: await docxFixture(),
  });
  assert.equal(response.status, 200);
  assert.equal(inputs.length, 1);
  assert.match(inputs[0].text, /Extra sammanhang/);
  assert.match(inputs[0].text, /Ta med matsäck/);
  assert.equal(inputs[0].document, undefined);
  assert.equal(
    (
      await request("/api/extract", "POST", {
        document: { name: "bad.docx", data: "YWJj" },
      })
    ).status,
    400,
  );
  assert.equal(inputs.length, 1);
});

test("audience defaults to uploader for work/leisure and preschool requires a child", async (t) => {
  const { request } = await serve(t, {
    apiKey: "mock",
    extract: async () => {
      return {
        events: [
          {
            title: "Arbete",
            date: "2026-12-01",
            category: "arbete",
            responsible: "Alex",
            participants: [],
            confidence: "high",
          },
          {
            title: "Dagis",
            date: "2026-12-02",
            category: "dagis",
            responsible: "Kim",
            participants: [],
            confidence: "high",
          },
          {
            title: "Utflykt",
            date: "2026-12-03",
            category: "dagis",
            child: "Sam",
            participants: ["Kim"],
            confidence: "high",
          },
          {
            title: "Träning",
            date: "2026-12-04",
            category: "fritid",
            participants: ["Alex"],
            confidence: "high",
          },
        ],
      };
    },
  });
  const extracted = await request("/api/extract", "POST", {
    text: "Test",
    submitter: "Kim",
  });
  const events = extracted.body.events;
  assert.deepEqual(
    events.map((event) => {
      return event.participants;
    }),
    [["Kim"], [], ["Sam"], ["Alex"]],
  );
  assert.ok(
    events.every((event) => {
      return event.responsible === "";
    }),
  );
  const saved = await request("/api/events/batch", "POST", { events });
  assert.equal(saved.body.saved.length, 3);
  assert.equal(saved.body.review.length, 1);
  assert.match(saved.body.review[0].needsClarification, /barn/);
});

test("editing updates the same ID, preserves author/activity, rejects invalid data and duplicates", async (t) => {
  const { request } = await serve(t);
  const original = (
    await request("/api/events", "POST", {
      title: "Original",
      date: "2026-12-01",
      category: "arbete",
      createdBy: "Kim",
    })
  ).body;
  const activity = (await request("/api/activity")).body;
  const updated = await request(`/api/events/${original.id}`, "PUT", {
    ...original,
    title: "Ändrad",
    category: "dagis",
    child: "Robin",
    participants: ["Robin"],
    createdBy: "Alex",
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.id, original.id);
  assert.equal(updated.body.createdBy, "Kim");
  assert.equal(updated.body.createdAt, original.createdAt);
  assert.deepEqual(updated.body.participants, ["Robin"]);
  assert.deepEqual((await request("/api/activity")).body, activity);
  assert.equal(
    (
      await request(`/api/events/${original.id}`, "PUT", {
        ...updated.body,
        date: "2026-02-30",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/events/${original.id}`, "PUT", {
        ...updated.body,
        child: "",
        participants: [],
      })
    ).status,
    400,
  );
  const other = (
    await request("/api/events", "POST", { ...updated.body, title: "Annat" })
  ).body;
  assert.equal(
    (await request(`/api/events/${other.id}`, "PUT", updated.body)).status,
    409,
  );
  assert.equal((await request("/api/events/missing", "PUT", updated.body)).status, 404);
  const rows = (await request("/api/events?from=2026-12-01&days=6")).body;
  assert.equal(rows.length, 2);
  assert.equal(
    rows.find((event) => {
      return event.id === original.id;
    }).title,
    "Ändrad",
  );
});

test("manual preschool edits can concern both children or all four family members", async (t) => {
  const { request } = await serve(t);
  const people = ["Alex", "Kim", "Robin", "Sam"];
  const created = await request("/api/events", "POST", {
    title: "Familjefest",
    date: "2026-12-01",
    category: "dagis",
    participants: people,
    createdBy: "Alex",
  });
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.participants, people);
  assert.equal(created.body.child, "Båda barnen");
  const edited = await request(`/api/events/${created.body.id}`, "PUT", {
    ...created.body,
    participants: ["Robin", "Sam"],
  });
  assert.equal(edited.status, 200);
  assert.deepEqual(edited.body.participants, ["Robin", "Sam"]);
  assert.equal(edited.body.child, "Båda barnen");
});

test("credit endpoints persist a baseline, reject cross-site changes and never return credentials", async (t) => {
  const { request } = await serve(t, {
    adminKey: "fake-admin-private",
    creditNow: () => {
      return Date.parse("2026-11-30T12:00:00Z");
    },
    creditFetch: async () => {
      return new Response(
        JSON.stringify({
          data: [{ results: [{ amount: { value: 2, currency: "usd" } }] }],
          has_more: false,
        }),
      );
    },
  });
  assert.equal((await request("/api/credits")).body.status, "needs_balance");
  assert.equal(
    (
      await request(
        "/api/credits",
        "PUT",
        { balanceUsd: 25 },
        { Origin: "https://untrusted.example" },
      )
    ).status,
    403,
  );
  assert.equal((await request("/api/credits", "PUT", { balanceUsd: -1 })).status, 400);
  const saved = await request("/api/credits", "PUT", { balanceUsd: 25 });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.estimatedBalance, 25);
  assert.equal((await request("/api/credits")).body.estimatedBalance, 25);
  assert.ok(!JSON.stringify(saved).includes("fake-admin-private"));
  assert.deepEqual((await request("/api/activity")).body, {
    lastInfoAddedAt: null,
    lastInfoAddedBy: null,
  });
});
test("manual birthdays persist and recur without changing ordinary events", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "birthdays-"));
  const dbPath = path.join(directory, "test.sqlite");
  const { request } = await serve(t, { dbPath });
  const pathB = "/api/birthdays";
  for (const birthDate of [
    "2023-02-29",
    "2999-01-01",
    "0000-01-01",
    "2020-04-31",
    "invalid",
  ]) {
    assert.equal((await request(pathB, "POST", { name: "A", birthDate })).status, 400);
  }
  const person = { name: "Test", birthDate: "2000-02-29" };
  assert.equal((await request(pathB, "POST", { ...person, name: " " })).status, 400);
  const added = await request(pathB, "POST", person);
  assert.equal(added.status, 201);
  const id = added.body.id;
  assert.equal((await request(pathB, "POST", { ...person, name: " test " })).status, 409);
  const reopened = await serve(t, { dbPath });
  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });
  assert.equal((await reopened.request(pathB)).body[0].birthDate, person.birthDate);
  const query = "/api/events?days=14&from=2027-02-14";
  assert.deepEqual((await request(query)).body, []);
  const event = (await request(query + "&birthdays=1")).body[0];
  assert.equal(event.date, "2027-02-28");
  assert.equal(event.age, 27);
  assert.equal(event.title, "Test fyller 27 år");
  assert.equal(event.birthDate, undefined);
  assert.equal(
    (await request("/api/events?days=1&from=2028-02-28&birthdays=1")).body[0].date,
    "2028-02-29",
  );
  assert.equal(
    (await request(pathB + "/" + id, "PUT", { name: "Test B", birthDate: "1990-01-01" }))
      .status,
    200,
  );
  assert.deepEqual((await request(query + "&birthdays=1")).body, []);
  const newYear = "/api/events?days=14&from=2026-12-23&birthdays=1";
  assert.equal((await request(newYear)).body[0].title, "Test B fyller 37 år");
  assert.equal((await request(pathB + "/" + id, "DELETE")).status, 204);
  assert.deepEqual((await request(newYear)).body, []);
  assert.equal((await request(pathB + "/" + id, "PUT", person)).status, 404);
});
