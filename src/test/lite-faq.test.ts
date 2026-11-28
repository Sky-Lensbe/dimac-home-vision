// @vitest-environment jsdom

import { afterAll, beforeAll, expect, it, vi } from "vitest";

let host: HTMLElement;

beforeAll(async () => {
  vi.stubGlobal("CSSStyleSheet", class { replaceSync() {} async replace() { return this; } });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => "" })));
  document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
  const { loadRouteStyles } = await import("@/lite/shared");
  await loadRouteStyles("pages");
  await import("@/lite/pages/woningscan");
  host = document.createElement("dimac-page-woningscan");
  document.body.append(host);
});

afterAll(() => {
  host.remove();
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
});

it("opens the first FAQ and groups questions into one exclusive accordion", () => {
  const items = host.shadowRoot!.querySelectorAll<HTMLDetailsElement>(".faq-list details");

  expect(items[0].open).toBe(true);
  expect([...items].every((item) => item.getAttribute("name") === "woningscan-faq")).toBe(true);
});
