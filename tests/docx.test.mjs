import assert from "node:assert/strict";
import test from "node:test";
import { extractDocumentText, DocumentInputError } from "../server/documents/docx.js";
import { docxFixture } from "./helpers/docx.mjs";

test("DOCX extraction returns document text without formatting", async () => {
  assert.equal(
    await extractDocumentText(await docxFixture()),
    "Utflykt torsdag 3.12.2026 kl. 09:30. Ta med matsäck.",
  );
});

test("invalid, empty and oversized DOCX input produces useful input errors", async () => {
  for (const document of [
    { name: "old.doc", data: "YWJj" },
    { name: "broken.docx", data: "YWJj" },
    { name: "bad.docx", data: "***" },
    await docxFixture(""),
    await docxFixture("x".repeat(100001)),
  ]) {
    await assert.rejects(() => {
      return extractDocumentText(document);
    }, DocumentInputError);
  }
});

test("compressed documents exceeding the expansion limit are rejected", async () => {
  await assert.rejects(() => {
    return docxFixture("x".repeat(25 * 1024 * 1024)).then(extractDocumentText);
  }, DocumentInputError);
});
