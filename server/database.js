import { normalizeAudience } from "./events/audience.js";
import Database from "better-sqlite3";
export function openDatabase(dbPath) {
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(`CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,title TEXT NOT NULL,details TEXT DEFAULT '',date TEXT NOT NULL,start_time TEXT DEFAULT '',end_time TEXT DEFAULT '',all_day INTEGER DEFAULT 0,category TEXT DEFAULT 'övrigt',child TEXT DEFAULT '',responsible TEXT DEFAULT '',participants TEXT DEFAULT '[]',location TEXT DEFAULT '',bring_items TEXT DEFAULT '[]',source TEXT DEFAULT '',created_by TEXT DEFAULT '',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS birthdays(id TEXT PRIMARY KEY,name TEXT NOT NULL,birth_date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS app_metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL);
INSERT OR IGNORE INTO app_metadata(key,value) SELECT 'lastInfoAddedAt', MAX(created_at) FROM events HAVING MAX(created_at) IS NOT NULL;
INSERT OR IGNORE INTO app_metadata(key,value) SELECT 'lastInfoAddedBy',created_by FROM events WHERE created_at=(SELECT value FROM app_metadata WHERE key='lastInfoAddedAt') ORDER BY rowid DESC LIMIT 1;`);
  const defaults = {
    family: ["Alex", "Kim", "Sam", "Robin"],
    groups: { Sam: "Grupp A", Robin: "Grupp B" },
  };
  for (const [k, v] of Object.entries(defaults)) {
    db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)").run(
      k,
      JSON.stringify(v),
    );
  }
  const getSettings = () => {
    return Object.fromEntries(
      db
        .prepare("SELECT key,value FROM settings")
        .all()
        .map((x) => {
          return [x.key, JSON.parse(x.value)];
        }),
    );
  };
  const toEvent = (r) => {
    return normalizeAudience({
      ...r,
      startTime: r.start_time,
      endTime: r.end_time,
      allDay: !!r.all_day,
      participants: JSON.parse(r.participants || "[]"),
      bringItems: JSON.parse(r.bring_items || "[]"),
      createdAt: r.created_at,
      createdBy: r.created_by,
    });
  };

  const getActivity = () => {
    const row = db
      .prepare("SELECT value FROM app_metadata WHERE key='lastInfoAddedAt'")
      .get();
    const author = db
      .prepare("SELECT value FROM app_metadata WHERE key='lastInfoAddedBy'")
      .get();
    return {
      lastInfoAddedAt: row?.value ?? null,
      lastInfoAddedBy: author?.value || null,
    };
  };
  return { db, getSettings, toEvent, getActivity };
}
