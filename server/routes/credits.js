import { Router } from "express";
import { createCreditService, CreditError } from "@family/credit-chip/server";

export function creditsRouter({ db, adminKey, fetchImpl, now }) {
  const router = Router();
  const service = createCreditService({
    adminKey,
    fetchImpl,
    now,
    loadState: () => {
      const row = db
        .prepare("SELECT value FROM app_metadata WHERE key='creditBalanceState'")
        .get();
      return row ? JSON.parse(row.value) : null;
    },
    saveState: (state) => {
      db.prepare(
        "INSERT INTO app_metadata(key,value) VALUES('creditBalanceState',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      ).run(JSON.stringify(state));
    },
  });
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.get("/", async (_req, res) => {
    try {
      res.json(await service.getStatus());
    } catch {
      res.status(503).json({ error: "Saldot kunde inte läsas." });
    }
  });
  router.put("/", async (req, res) => {
    const origin = req.get("Origin");
    if (
      req.get("Sec-Fetch-Site") === "cross-site" ||
      (origin &&
        ![`http://${req.get("host")}`, `https://${req.get("host")}`].includes(origin))
    ) {
      return res.status(403).json({ error: "Saldot måste ändras från appen." });
    }
    try {
      res.json(await service.setBalance(req.body?.balanceUsd));
    } catch (error) {
      res.status(error instanceof CreditError ? error.status : 503).json({
        error: error instanceof CreditError ? error.message : "Saldot kunde inte sparas.",
      });
    }
  });
  return router;
}
