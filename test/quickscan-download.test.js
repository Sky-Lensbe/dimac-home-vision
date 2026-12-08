import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReport } from "../supabase/functions/_shared/quickscan/engine.ts";

test("de PDF-downloadknop gebruikt het component en toont fouten", async (t) => {
  const registry = new Map();
  globalThis.HTMLElement = class {};
  globalThis.customElements = {
    get: (name) => registry.get(name),
    define: (name, element) => registry.set(name, element),
  };
  globalThis.document = {
    querySelector: () => ({ textContent: ":host { display: block; }" }),
    createTreeWalker: () => ({}),
    createComment: () => ({}),
  };
  globalThis.CSSStyleSheet = class { replaceSync() {} };
  process.env.SUPABASE_URL = "https://supabase.example.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  await import("../src/frontend/elements/quickscan.ts");
  const Component = registry.get("dimac-quickscan");
  assert.ok(Component);
  const component = Object.assign(Object.create(Component.prototype), {
    answers: {}, currentId: null, stage: "report",
    requestRender() {},
    report: buildReport({}), meta: { reportNumber: "QS-20261129-TEST1234", name: "Test", municipality: "Test", date: "2026-11-29" },
  });
  const downloadPdf = component.downloadPdf;
  let calledWith;
  component.downloadPdf = function () { calledWith = this; };

  const findDownloadHandler = (value) => {
    if (!value || typeof value !== "object") return;
    if (value.strings && value.values) {
      for (let i = 0; i < value.values.length; i++) {
        if (value.strings[i].endsWith("@click=") && value.strings[i + 1].includes("Download mijn PDF")) return value.values[i];
      }
      for (const child of value.values) {
        const found = findDownloadHandler(child);
        if (found) return found;
      }
    } else if (Array.isArray(value)) {
      for (const child of value) {
        const found = findDownloadHandler(child);
        if (found) return found;
      }
    }
  };
  const handler = findDownloadHandler(component.render());
  assert.equal(typeof handler, "function");
  await handler.call({});
  assert.equal(calledWith, component);
  const status = { textContent: "" };
  component.shadowRoot = { querySelector: () => status };
  component.report = null;
  component.downloadPdf = downloadPdf;
  const log = t.mock.method(console, "error", () => {});
  await handler.call({});
  assert.match(status.textContent, /Uw PDF kon niet worden gemaakt/);
  assert.equal(log.mock.calls.length, 1);
});
