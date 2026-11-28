import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { LiteElement } from "@vandeurenglenn/lite";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: {}, functions: {} },
}));

let app: HTMLElement;
const fetchPage = vi.fn((_url: string, options: { signal: AbortSignal }) => new Promise<Response>((_resolve, reject) => {
  options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
}));

beforeAll(async () => {
  vi.stubGlobal("CSSStyleSheet", class { replaceSync() {} });
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  vi.stubGlobal("fetch", fetchPage);
  document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
  history.replaceState({}, "", "/contact");
  app = document.createElement("dimac-app");
  document.body.append(app);
  const { html } = await import("@/lite/shared");
  const { mountPage } = await import("@/lite/elements/app");
  expect(customElements.get("dimac-app")).toBeUndefined();
  mountPage(html`<a href="#details">Details</a><a href="/over">Over</a><a href="https://example.org/">Extern</a><a href="/assets/report.pdf">PDF</a><section id="details"></section>`, [new CSSStyleSheet()]);
});

afterAll(() => {
  app.remove();
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
  history.replaceState({}, "", "/");
});

it("handles an in-page fragment inside the shadow root", () => {
  const root = app.shadowRoot!;
  const target = root.getElementById("details")!;
  target.scrollIntoView = vi.fn();
  const event = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });

  root.querySelector<HTMLAnchorElement>('a[href="#details"]')!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(location.hash).toBe("#details");
  expect(target.scrollIntoView).toHaveBeenCalled();
});

it("handles an in-page fragment inside a nested page shadow root", () => {
  const nested = document.createElement("div");
  app.shadowRoot!.append(nested);
  const page = nested.attachShadow({ mode: "open" });
  page.innerHTML = '<a href="#nested">Details</a><section id="nested"></section>';
  const target = page.getElementById("nested")!;
  target.scrollIntoView = vi.fn();
  const event = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
  page.querySelector("a")!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(location.hash).toBe("#nested");
  expect(target.scrollIntoView).toHaveBeenCalled();
  nested.remove();
});

it("loads internal pages without replacing the document and cancels stale navigation", () => {
  const event = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
  app.shadowRoot!.querySelector<HTMLAnchorElement>('a[href="/over"]')!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(fetchPage).toHaveBeenCalledWith(new URL("/over", location.href).href, expect.objectContaining({ signal: expect.any(AbortSignal) }));
  expect(location.pathname).toBe("/contact");
  const signal = fetchPage.mock.calls.at(-1)![1].signal;
  app.shadowRoot!.querySelector<HTMLAnchorElement>('a[href="#details"]')!.click();
  expect(signal.aborted).toBe(true);
});

it("leaves external, file and modified clicks to the browser", () => {
  for (const [selector, init] of [
    ['a[href="https://example.org/"]', {}],
    ['a[href="/assets/report.pdf"]', {}],
    ['a[href="/over"]', { ctrlKey: true }],
  ] as const) {
    let intercepted = true;
    app.addEventListener("click", (event) => {
      intercepted = event.defaultPrevented;
      event.preventDefault();
    }, { once: true });
    app.shadowRoot!.querySelector<HTMLAnchorElement>(selector)!.dispatchEvent(new MouseEvent("click", {
      bubbles: true, composed: true, cancelable: true, ...init,
    }));
    expect(intercepted).toBe(false);
  }
});

it("replaces page content while preserving the shell and header", async () => {
  const root = app.shadowRoot!;
  const header = root.querySelector("dimac-header");
  const { html } = await import("@/lite/shared");
  const { mountPage } = await import("@/lite/elements/app");
  mountPage(html`<h1>Andere pagina</h1>`, [new CSSStyleSheet()]);
  await Promise.resolve();
  expect(root.querySelector("dimac-header")).toBe(header);
  expect(root.querySelector("main h1")?.textContent).toBe("Andere pagina");
  expect(root.querySelector('a[href="/over"]')).toBeNull();
});

it("updates the menu and reconnects its navigation listeners", async () => {
  await import("@/lite/elements/header");
  const header = document.createElement("dimac-header") as LiteElement;
  document.body.append(header);
  const toggle = () => header.shadowRoot!.querySelector<HTMLButtonElement>(".menu-toggle")!;

  toggle().click();
  await header.rendered;
  expect(toggle().getAttribute("aria-expanded")).toBe("true");
  window.dispatchEvent(new Event("dimac-navigation"));
  await header.rendered;
  expect(toggle().getAttribute("aria-expanded")).toBe("false");

  header.remove();
  document.body.append(header);
  toggle().click();
  await header.rendered;
  window.dispatchEvent(new Event("popstate"));
  await header.rendered;
  expect(toggle().getAttribute("aria-expanded")).toBe("false");
  header.remove();
});

it("registers every route page as a LiteElement", async () => {
  await Promise.all([
    import("@/lite/pages/home"), import("@/lite/pages/projects"), import("@/lite/pages/project-detail"),
    import("@/lite/pages/renovation"), import("@/lite/pages/woningscan"), import("@/lite/pages/about"),
    import("@/lite/pages/contact"), import("@/lite/pages/privacy"), import("@/lite/pages/cookies"),
    import("@/lite/pages/terms"), import("@/lite/pages/legal-notice"), import("@/lite/pages/quickscan"),
    import("@/lite/pages/admin"), import("@/lite/pages/not-found"),
  ]);
  for (const name of [
    "home", "projects", "project-detail", "renovation", "woningscan", "about", "contact",
    "privacy", "cookies", "terms", "legal-notice", "quickscan", "admin", "not-found",
  ]) {
    const constructor = customElements.get(`dimac-page-${name}`);
    expect(constructor, name).toBeDefined();
    expect(constructor!.prototype, name).toBeInstanceOf(LiteElement);
  }
});
