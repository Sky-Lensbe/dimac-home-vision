import { afterAll, beforeAll, expect, it, vi } from "vitest";

let host: HTMLElement;

beforeAll(async () => {
  vi.stubGlobal("CSSStyleSheet", class { replaceSync() {} async replace() { return this; } });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => "" })));
  document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
  const { loadRouteStyles } = await import("@/lite/shared");
  await loadRouteStyles("pages", false);
  await import("@/lite/pages/legal-notice");
  host = document.createElement("dimac-page-legal-notice");
  document.body.append(host);
});

afterAll(() => {
  host.remove();
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
});

it("shows company details and working legal-document references", () => {
  const root = host.shadowRoot!;
  expect(root.querySelector('a[href^="tel:"]')?.getAttribute("href")).toBe("tel:+3213355335");
  expect(root.querySelector('a[href="mailto:info@dimac.be"]')).not.toBeNull();
  expect(root.querySelector("#documenten h2")?.textContent).toContain("Juridische documenten");
  expect(root.querySelector('#documenten a[href="/algemene-voorwaarden#herroepingsrecht"]')).not.toBeNull();
  expect(root.querySelector('a[href="#documenten"]')).not.toBeNull();
});
