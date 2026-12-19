import mammoth from "mammoth";
import yauzl from "yauzl";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 24 * 1024 * 1024;
export class DocumentInputError extends Error {}

function validateArchive(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, validateEntrySizes: true },
      (error, zip) => {
        if (error) {
          reject(error);
          return;
        }
        let entries = 0,
          declaredBytes = 0,
          actualBytes = 0,
          hasDocument = false;
        const fail = (error) => {
          zip.close();
          reject(error);
        };
        zip.on("error", fail);
        zip.on("end", () => {
          if (hasDocument) {
            resolve();
          } else {
            reject(new Error("Missing Word document"));
          }
        });
        zip.on("entry", (entry) => {
          entries++;
          declaredBytes += entry.uncompressedSize;
          if (
            entries > 1000 ||
            declaredBytes > MAX_EXPANDED_BYTES ||
            entry.generalPurposeBitFlag & 1
          ) {
            fail(new Error("Unsupported document archive"));
            return;
          }
          if (entry.fileName === "word/document.xml") {
            hasDocument = true;
          }
          if (entry.fileName.endsWith("/")) {
            zip.readEntry();
            return;
          }
          zip.openReadStream(entry, (error, stream) => {
            if (error) {
              fail(error);
              return;
            }
            stream.on("error", fail);
            stream.on("data", (chunk) => {
              actualBytes += chunk.length;
              if (actualBytes > MAX_EXPANDED_BYTES) {
                stream.destroy(new Error("Expanded document too large"));
              }
            });
            stream.on("end", () => {
              zip.readEntry();
            });
          });
        });
        zip.readEntry();
      },
    );
  });
}

export async function extractDocumentText(document) {
  if (
    !document ||
    typeof document.name !== "string" ||
    !document.name.toLowerCase().endsWith(".docx") ||
    typeof document.data !== "string" ||
    !document.data ||
    document.data.length > Math.ceil(MAX_FILE_BYTES / 3) * 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(document.data)
  ) {
    throw new DocumentInputError("Välj ett Word-dokument (.docx), högst 8 MB.");
  }
  const buffer = Buffer.from(document.data, "base64");
  if (buffer.length > MAX_FILE_BYTES) {
    throw new DocumentInputError("Dokumentet är för stort. Max 8 MB.");
  }
  let text;
  try {
    await validateArchive(buffer);
    const result = await mammoth.extractRawText(
      { buffer },
      { externalFileAccess: false },
    );
    text = result.value.trim();
  } catch {
    throw new DocumentInputError(
      "Kunde inte läsa dokumentet. Välj en giltig .docx-fil utan lösenord.",
    );
  }
  if (!text) {
    throw new DocumentInputError(
      "Dokumentet saknar läsbar text. Ladda upp en bild eller klistra in texten i stället.",
    );
  }
  if (text.length > 100000) {
    throw new DocumentInputError(
      "Dokumentet innehåller för mycket text. Dela upp det i mindre dokument.",
    );
  }
  return text;
}
