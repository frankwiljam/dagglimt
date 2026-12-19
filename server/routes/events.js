import { normalizeAudience } from "../events/audience.js";
import { duplicateMatch } from "../events/duplicates.js";
import { birthdayEvents } from "./birthdays.js";
import { Router } from "express";
import { createEventSaver } from "../events/save.js";
import { isValidEventInput } from "../validation.js";
export function eventsRouter({ db, toEvent }) {
  const router = Router();
  const saveEvents = createEventSaver({ db, toEvent });
  router.get("/", (req, res) => {
    const limit = Math.min(Number(req.query.days) || 28, 365);
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Helsinki",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const start = /^\d{4}-\d{2}-\d{2}$/.test(req.query.from || "")
      ? req.query.from
      : today;
    const until = new Date(new Date(`${start}T12:00:00Z`).getTime() + limit * 86400000)
      .toISOString()
      .slice(0, 10);
    const rows = db
      .prepare(
        "SELECT * FROM events WHERE date>=? AND date<=? ORDER BY date,start_time,title",
      )
      .all(start, until)
      .map(toEvent);
    if (req.query.birthdays === "1") {
      const birthdays = birthdayEvents(db, start, until);
      return res.json(
        [...birthdays, ...rows].sort((a, b) => {
          return a.date.localeCompare(b.date);
        }),
      );
    }
    res.json(rows);
  });
  router.post("/", (req, res) => {
    const e = req.body || {};
    if (!isValidEventInput(e)) {
      return res.status(400).json({ error: "Rubrik och datum behövs" });
    }
    const result = saveEvents([e], { reviewed: true });
    if (result.duplicates.length) {
      return res.status(200).json({ ...result.duplicates[0], duplicate: true });
    }
    if (result.review.length) {
      return res.status(400).json({ error: result.review[0].needsClarification });
    }
    res.status(201).json(result.saved[0]);
  });
  router.post("/batch", (req, res) => {
    const { events, reviewed = false } = req.body || {};
    if (
      !Array.isArray(events) ||
      events.length === 0 ||
      events.length > 100 ||
      typeof reviewed !== "boolean" ||
      !events.every((event) => {
        return (
          event &&
          typeof event === "object" &&
          isValidEventInput({ ...event, date: "2026-01-01" }) &&
          (event.date === null || typeof event.date === "string") &&
          (event.confidence === undefined ||
            ["high", "medium", "low"].includes(event.confidence)) &&
          (event.needsClarification === undefined ||
            typeof event.needsClarification === "string")
        );
      })
    ) {
      return res
        .status(400)
        .json({ error: "Ogiltiga händelser. Kontrollera underlaget och försök igen." });
    }
    res.json(saveEvents(events, { reviewed }));
  });
  router.put("/:id", (req, res) => {
    if (!isValidEventInput(req.body)) {
      return res.status(400).json({ error: "Kontrollera rubrik, datum och tider." });
    }
    const update = db.transaction(() => {
      const existing = db.prepare("SELECT * FROM events WHERE id=?").get(req.params.id);
      if (!existing) {
        return { status: 404, body: { error: "Händelsen finns inte kvar." } };
      }
      const event = normalizeAudience({ ...req.body, createdBy: existing.created_by });
      if (!event.participants.length) {
        return { status: 400, body: { error: "Välj vem inlägget gäller." } };
      }
      const others = db
        .prepare("SELECT * FROM events WHERE date=? AND id<>?")
        .all(event.date, req.params.id)
        .map(toEvent);
      if (duplicateMatch(event, others)?.kind === "exact") {
        return {
          status: 409,
          body: { error: "Ett likadant inlägg finns redan. Ändringarna sparades inte." },
        };
      }
      db.prepare(
        `UPDATE events SET title=?,details=?,date=?,start_time=?,end_time=?,all_day=?,category=?,child=?,responsible='',participants=?,location=?,bring_items=? WHERE id=?`,
      ).run(
        event.title.trim(),
        event.details || "",
        event.date,
        event.startTime || "",
        event.endTime || "",
        event.allDay ? 1 : 0,
        event.category,
        event.child,
        JSON.stringify(event.participants),
        event.location || "",
        JSON.stringify(event.bringItems || []),
        req.params.id,
      );
      return {
        status: 200,
        body: toEvent(db.prepare("SELECT * FROM events WHERE id=?").get(req.params.id)),
      };
    });
    const result = update.immediate();
    return res.status(result.status).json(result.body);
  });
  router.delete("/:id", (req, res) => {
    const r = db.prepare("DELETE FROM events WHERE id=?").run(req.params.id);
    if (!r.changes) {
      return res.status(404).json({ error: "Händelsen hittades inte" });
    }
    res.status(204).end();
  });

  return router;
}
