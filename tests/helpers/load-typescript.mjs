import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
const require = createRequire(import.meta.url);
const modules = new Map();

// Compile small component trees for server-rendering tests without a browser or build output.
export function componentUrl(file) {
  if (modules.has(file)) {
    return modules.get(file);
  }
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const code = outputText.replace(/from "([^"]+)"/g, (_, name) => {
    let url;
    if (name.startsWith(".")) {
      const base = resolve(dirname(file), name);
      const target = [base, base + ".tsx", base + ".ts"].find(existsSync);
      if (!target) {
        throw new Error(`Cannot resolve ${name}`);
      }
      url = componentUrl(target);
    } else {
      url = pathToFileURL(require.resolve(name)).href;
    }
    return `from ${JSON.stringify(url)}`;
  });
  const url = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
  modules.set(file, url);
  return url;
}
