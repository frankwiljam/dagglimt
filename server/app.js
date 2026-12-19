import { creditsRouter } from "./routes/credits.js";
import { birthdaysRouter } from "./routes/birthdays.js";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDatabase } from "./database.js";
import { eventsRouter } from "./routes/events.js";
import { settingsRouter } from "./routes/settings.js";
import { extractionRouter } from "./routes/extract.js";
import { createExtractor } from "./ai/extract.js";
const directory = path.dirname(fileURLToPath(import.meta.url));
export function createApp({
  dbPath,
  apiKey,
  model,
  extract,
  adminKey,
  creditFetch,
  creditNow,
} = {}) {
  const store = openDatabase(
    dbPath ?? path.join(directory, "..", "data", "dagglimt.sqlite"),
  );
  const app = express();
  app.use(express.json({ limit: "12mb" }));
  app.get("/api/health", (_, res) => {
    res.json({ ok: true, aiConfigured: Boolean(apiKey) });
  });
  app.get("/api/activity", (_, res) => {
    res.json(store.getActivity());
  });
  app.use(
    "/api/credits",
    creditsRouter({ db: store.db, adminKey, fetchImpl: creditFetch, now: creditNow }),
  );
  app.use("/api/birthdays", birthdaysRouter(store));
  app.use("/api/events", eventsRouter(store));
  app.use("/api/settings", settingsRouter(store));
  app.use(
    "/api/extract",
    extractionRouter({
      ...store,
      aiConfigured: Boolean(apiKey),
      extract: extract ?? createExtractor({ apiKey, model }),
    }),
  );
  app.use("/embed/assets", express.static(path.join(directory, "..", "dist", "assets")));
  app.use(express.static(path.join(directory, "..", "dist")));
  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(directory, "..", "dist", "index.html"));
  });
  return {
    app,
    close: () => {
      store.db.close();
    },
  };
}
