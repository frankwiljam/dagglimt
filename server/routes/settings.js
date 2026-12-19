import { Router } from "express";
export function settingsRouter({ db, getSettings }) {
  const router = Router();
  router.get("/", (_, res) => {
    return res.json(getSettings());
  });
  router.put("/", (req, res) => {
    const { groups } = req.body || {};
    if (
      !groups ||
      typeof groups !== "object" ||
      Array.isArray(groups) ||
      !Object.values(groups).every((value) => {
        return typeof value === "string";
      })
    ) {
      return res.status(400).json({ error: "Ogiltiga inställningar" });
    }
    db.prepare(
      "INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    ).run("groups", JSON.stringify(groups));
    res.json(getSettings());
  });

  return router;
}
