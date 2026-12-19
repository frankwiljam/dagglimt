import assert from "node:assert/strict";
import test from "node:test";
import { createExtractor } from "../server/ai/extract.js";
import { extractionSchema } from "../server/ai/schema.js";

test("AI adapter sends text, image and family context with a strict schema", async () => {
  let request;
  const client = {
    responses: {
      create: async (input) => {
        request = input;
        return { output_text: '{"events":[]}' };
      },
    },
  };
  const extract = createExtractor({ client, model: "test-model" });
  const result = await extract(
    {
      text: "Utflykt på torsdag",
      submitter: "Kim",
      image: { mimeType: "image/png", data: "test-base64" },
    },
    {
      family: ["Kim", "Alex"],
      groups: { Sam: "Grupp A", Robin: "Grupp B" },
    },
  );
  assert.deepEqual(result, { events: [] });
  assert.equal(request.model, "test-model");
  assert.match(request.input[0].content[0].text, /Grupp A/);
  assert.match(request.input[0].content[0].text, /Utflykt på torsdag/);
  assert.equal(
    request.input[0].content[1].image_url,
    "data:image/png;base64,test-base64",
  );
  assert.equal(request.text.format.strict, true);
  assert.deepEqual(extractionSchema.required, ["events"]);
  assert.deepEqual(
    [...extractionSchema.properties.events.items.required].sort(),
    Object.keys(extractionSchema.properties.events.items.properties).sort(),
  );
});

test("AI adapter rejects malformed provider output", async () => {
  for (const output_text of ["not JSON", "{}"]) {
    const extract = createExtractor({
      client: {
        responses: {
          create: async () => {
            return { output_text };
          },
        },
      },
    });
    await assert.rejects(() => {
      return extract({ text: "Test" }, { family: [], groups: {} });
    });
  }
});
