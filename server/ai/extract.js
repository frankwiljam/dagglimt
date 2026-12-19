import OpenAI from "openai";
import { extractionSchema } from "./schema.js";
import { extractionPrompt } from "./prompt.js";
export function createExtractor({ apiKey, model = "gpt-4.1-mini", client }) {
  const provider =
    client ?? (apiKey ? new OpenAI({ apiKey, timeout: 30000, maxRetries: 1 }) : null);
  return async function extract({ text = "", image, submitter = "" }, settings) {
    const content = [
      {
        type: "input_text",
        text: extractionPrompt(settings, submitter) + "\n\nText:\n" + text,
      },
    ];
    if (image) {
      content.push({
        type: "input_image",
        image_url: `data:${image.mimeType};base64,${image.data}`,
      });
    }
    const response = await provider.responses.create({
      model,
      input: [{ role: "user", content }],
      text: {
        format: {
          type: "json_schema",
          name: "family_events",
          strict: true,
          schema: extractionSchema,
        },
      },
    });
    const result = JSON.parse(response.output_text);
    if (!result || !Array.isArray(result.events)) {
      throw new Error("Invalid extraction response");
    }
    return result;
  };
}
