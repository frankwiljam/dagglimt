import { normalizeAudience } from "../events/audience.js";
import { extractDocumentText, DocumentInputError } from "../documents/docx.js";
import { Router } from "express";
import { isValidExtractionInput } from "../validation.js";
export function extractionRouter({ getSettings, extract, aiConfigured }) {
  const router = Router();
  router.post("/", async (req, res) => {
    if (!aiConfigured) {
      return res.status(503).json({ error: "OPENAI_API_KEY saknas i serverns miljö." });
    }
    if (!isValidExtractionInput(req.body)) {
      return res.status(400).json({ error: "Lägg till giltig text eller en bild." });
    }
    try {
      const { document, ...input } = req.body;
      if (document) {
        input.text = [input.text || "", await extractDocumentText(document)]
          .filter(Boolean)
          .join("\n\n");
      }
      const result = await extract(input, getSettings());
      return res.json({
        ...result,
        events: result.events.map((event) => {
          const normalized = normalizeAudience(event, input.submitter, true);
          if (normalized.category === "dagis" && !normalized.participants.length) {
            normalized.needsClarification = "Välj vilket barn dagisinformationen gäller.";
          }
          return normalized;
        }),
      });
    } catch (error) {
      if (error instanceof DocumentInputError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("extract failed", { status: Number(error?.status) || 500 });
      return res.status(500).json({
        error: "Kunde inte tolka underlaget. Försök igen eller klistra in texten.",
      });
    }
  });
  return router;
}
