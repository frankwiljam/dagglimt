import { normalizeAudience } from "./audience.js";
import { randomUUID } from "node:crypto";
import { duplicateMatch } from "./duplicates.js";
import { isValidEventInput } from "../validation.js";

export function createEventSaver({ db, toEvent }) {
  const insert = db.prepare(
    `INSERT INTO events(id,title,details,date,start_time,end_time,all_day,category,child,responsible,participants,location,bring_items,source,created_by,created_at) VALUES(@id,@title,@details,@date,@start_time,@end_time,@all_day,@category,@child,@responsible,@participants,@location,@bring_items,@source,@created_by,@created_at)`,
  );
  const save = db.transaction((events, reviewed) => {
    const result = { saved: [], duplicates: [], review: [] };
    for (const input of events) {
      const event = normalizeAudience(input);
      if (!isValidEventInput(event)) {
        result.review.push({
          ...event,
          needsClarification: "Kontrollera rubrik, datum och tider före sparande.",
        });
        continue;
      }
      const candidates = db
        .prepare("SELECT * FROM events WHERE date=?")
        .all(event.date)
        .map(toEvent);
      const match = duplicateMatch(event, candidates);
      if (match?.kind === "exact") {
        result.duplicates.push(match.event);
        continue;
      }
      if (event.category === "dagis" && !event.participants.length) {
        result.review.push({
          ...event,
          needsClarification: "Välj vilket barn dagisinformationen gäller.",
        });
        continue;
      }
      if (!reviewed) {
        if (match?.kind === "possible") {
          result.review.push({
            ...event,
            needsClarification: `Möjlig dublett: ”${match.event.title}” finns redan ${match.event.date}. Välj Spara bara om detta är en separat händelse.`,
          });
          continue;
        }
        if (event.confidence !== "high" || event.needsClarification) {
          result.review.push({
            ...event,
            needsClarification:
              event.needsClarification ||
              "AI-tolkningen är osäker. Kontrollera uppgifterna före sparande.",
          });
          continue;
        }
      }
      const id = randomUUID(),
        createdAt = new Date().toISOString();
      insert.run({
        id,
        title: event.title.trim(),
        details: event.details || "",
        date: event.date,
        start_time: event.startTime || "",
        end_time: event.endTime || "",
        all_day: event.allDay ? 1 : 0,
        category: event.category || "fritid",
        child: event.child || "",
        responsible: event.responsible || "",
        participants: JSON.stringify(event.participants || []),
        location: event.location || "",
        bring_items: JSON.stringify(event.bringItems || []),
        source: event.source || "",
        created_by: event.createdBy || "",
        created_at: createdAt,
      });
      db.prepare(
        "INSERT INTO app_metadata(key,value) VALUES('lastInfoAddedAt',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      ).run(createdAt);
      db.prepare(
        "INSERT INTO app_metadata(key,value) VALUES('lastInfoAddedBy',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      ).run(event.createdBy || "");
      result.saved.push(toEvent(db.prepare("SELECT * FROM events WHERE id=?").get(id)));
    }
    return result;
  });
  // Immediate transactions serialize duplicate checks and writes, including separate connections.
  return (events, { reviewed = false } = {}) => {
    return save.immediate(events, reviewed);
  };
}
