import { Router } from "express";
import { randomUUID } from "node:crypto";

function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" }).format(
    new Date(),
  );
}
function valid(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(value + "T12:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
function anniversary(birthDate, year) {
  const date = year + birthDate.slice(4);
  return valid(date) ? date : year + "-02-28";
}
function all(db) {
  return db
    .prepare("SELECT id,name,birth_date AS birthDate FROM birthdays ORDER BY name")
    .all();
}
export function birthdayEvents(db, start, until) {
  const result = [];
  for (const person of all(db)) {
    for (
      let year = Number(start.slice(0, 4));
      year <= Number(until.slice(0, 4));
      year++
    ) {
      const date = anniversary(person.birthDate, year);
      const age = year - Number(person.birthDate.slice(0, 4));
      if (date < start || date > until || age < 1) {
        continue;
      }
      result.push({
        id: "birthday-" + person.id + "-" + year,
        birthdayId: person.id,
        birthdayName: person.name,
        age,
        date,
        title: person.name + " fyller " + age + " år",
        category: "födelsedag",
        allDay: true,
        startTime: "",
        endTime: "",
        details: "",
        participants: [],
        bringItems: [],
        child: "",
        responsible: "",
        location: "",
        createdBy: "",
        createdAt: "",
      });
    }
  }
  return result;
}
export function birthdaysRouter({ db }) {
  const router = Router();
  router.get("/", (_, res) => {
    const now = today();
    const people = all(db).map((person) => {
      let year = Number(now.slice(0, 4));
      const born = Number(person.birthDate.slice(0, 4));
      if (anniversary(person.birthDate, year) < now || born === year) {
        year++;
      }
      return {
        ...person,
        nextDate: anniversary(person.birthDate, year),
        age: year - born,
      };
    });
    res.set("Cache-Control", "no-store").json(
      people.sort((a, b) => {
        return a.nextDate.localeCompare(b.nextDate) || a.name.localeCompare(b.name, "sv");
      }),
    );
  });
  function save(req, res) {
    const name =
      typeof req.body?.name === "string"
        ? req.body.name.trim().replace(/\s+/gu, " ")
        : "";
    const birthDate = req.body?.birthDate;
    if (
      !name ||
      name.length > 80 ||
      !valid(birthDate) ||
      birthDate < "0001-01-01" ||
      birthDate > today()
    ) {
      return res.status(400).json({
        error: "Ange ett namn och ett giltigt födelsedatum som inte ligger i framtiden.",
      });
    }
    const id = req.params.id ?? randomUUID();
    if (
      all(db).some((p) => {
        return (
          p.id !== id &&
          p.birthDate === birthDate &&
          p.name.localeCompare(name, "sv", { sensitivity: "accent" }) === 0
        );
      })
    ) {
      return res
        .status(409)
        .json({ error: "Personen finns redan med det födelsedatumet." });
    }
    if (req.params.id) {
      if (
        !db
          .prepare("UPDATE birthdays SET name=?,birth_date=? WHERE id=?")
          .run(name, birthDate, id).changes
      ) {
        return res.status(404).json({ error: "Personen finns inte kvar." });
      }
    } else {
      db.prepare("INSERT INTO birthdays(id,name,birth_date) VALUES(?,?,?)").run(
        id,
        name,
        birthDate,
      );
    }
    res.status(req.params.id ? 200 : 201).json({ id, name, birthDate });
  }
  router.post("/", save);
  router.put("/:id", save);
  router.delete("/:id", (req, res) => {
    if (!db.prepare("DELETE FROM birthdays WHERE id=?").run(req.params.id).changes) {
      return res.status(404).json({ error: "Personen finns inte kvar." });
    }
    res.sendStatus(204);
  });
  return router;
}
