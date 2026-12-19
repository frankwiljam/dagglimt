import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { componentUrl } from "./helpers/load-typescript.mjs";
const { EventCard } = await import(
  componentUrl(fileURLToPath(new URL("../src/components/EventCard.tsx", import.meta.url)))
);
test("read-only cards retain event content but render no edit/delete/export buttons", () => {
  const props = {
    event: {
      id: "test",
      title: "Utflykt",
      date: "2026-12-03",
      details: "Ta med stövlar",
      allDay: true,
      participants: [],
      category: "fritid",
    },
    onEdit() {},
    onDelete() {},
  };
  const readonly = renderToStaticMarkup(
    createElement(EventCard, { ...props, readOnly: true }),
  );
  assert.match(readonly, /Utflykt/);
  assert.match(readonly, /Ta med stövlar/);
  assert.doesNotMatch(readonly, /<button/);
  const normal = renderToStaticMarkup(createElement(EventCard, props));
  assert.match(normal, /Redigera inlägg/);
  assert.match(normal, /Ta bort händelsen/);
});
