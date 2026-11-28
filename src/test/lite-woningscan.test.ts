import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LiteElement } from "@vandeurenglenn/lite";
import { formatEuro, scanTotal } from "@/data/woningscan";

class TestStyleSheet {
  replaceSync() {}
  async replace() { return this; }
}

describe("Lite Woningscan choices", () => {
  let host: HTMLElement;
  let root: ShadowRoot;

  beforeAll(async () => {
    vi.stubGlobal("CSSStyleSheet", TestStyleSheet);
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => "" })));
    document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
    history.replaceState({}, "", "/woningscan");
    const { loadRouteStyles } = await import("@/lite/shared");
    await loadRouteStyles("pages");
    await import("@/lite/pages/woningscan");
    host = document.createElement("dimac-page-woningscan");
    document.body.append(host);
    root = host.shadowRoot!;
  });

  afterAll(() => {
    host.remove();
    vi.unstubAllGlobals();
    document.head.innerHTML = "";
    history.replaceState({}, "", "/");
  });

  it("keeps the selected situation while synchronizing package and drone prices", async () => {
    expect(host).toBeInstanceOf(LiteElement);
    const situation = root.querySelector("dimac-scan-situations")!.shadowRoot!;
    const form = root.querySelector("dimac-request-form")!;
    const formRoot = form.shadowRoot!;
    expect(formRoot.querySelector(".scan-selection__drone")!.hasAttribute("hidden")).toBe(true);
    expect(formRoot.querySelector("[data-scan-total]")!.hasAttribute("hidden")).toBe(true);
    expect(formRoot.querySelector(".scan-selection__empty")!.hasAttribute("hidden")).toBe(false);
    const buttons = situation.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons[1].click();
    expect(form.getAttribute("situation")).toBe("renoveren");
    await Promise.resolve();
    expect(situation.querySelectorAll('[role="radio"]')[1].getAttribute("aria-checked")).toBe("true");

    const drone = root.querySelector<HTMLInputElement>("[data-scan-drone]")!;
    drone.click();
    formRoot.querySelector<HTMLInputElement>('[name="packageId"][value="woningscan-plus"]')!.click();
    expect(formRoot.querySelector(".scan-selection__drone")!.hasAttribute("hidden")).toBe(false);
    expect(formRoot.querySelector("[data-scan-total]")!.hasAttribute("hidden")).toBe(false);
    expect(formRoot.querySelector(".scan-selection__empty")!.hasAttribute("hidden")).toBe(true);
    expect(formRoot.querySelector<HTMLInputElement>('[name="drone"]')!.checked).toBe(true);
    expect(formRoot.querySelector("[data-scan-total]")!.textContent).toContain(formatEuro(scanTotal("woningscan-plus", true)));
    expect(root.querySelector('[data-scan-package="woningscan-plus"]')!.getAttribute("aria-pressed")).toBe("true");

    formRoot.querySelector<HTMLInputElement>('[name="drone"]')!.click();
    expect(drone.checked).toBe(false);
    expect(formRoot.querySelector("[data-scan-total]")!.textContent).toContain(formatEuro(scanTotal("woningscan-plus", false)));
  });

  it("updates the renamed request form when choosing a package on the page", () => {
    const form = root.querySelector("dimac-request-form")!;
    form.scrollIntoView = vi.fn();
    root.querySelector<HTMLButtonElement>('[data-scan-package="woningscan"]')!.click();

    expect(form.shadowRoot!.querySelector<HTMLInputElement>('[name="packageId"][value="woningscan"]')!.checked).toBe(true);
    expect(form.shadowRoot!.querySelector("[data-scan-total]")!.textContent).toContain(formatEuro(scanTotal("woningscan", false)));
    expect(form.scrollIntoView).toHaveBeenCalled();
  });

  it.each([
    ["contact", () => import("@/lite/pages/contact")],
    ["renovation", () => import("@/lite/pages/renovation")],
  ])("renders the request form in the %s LiteElement page", async (type, loadPage) => {
    await loadPage();
    const page = document.createElement(`dimac-page-${type}`);
    document.body.append(page);
    const form = page.shadowRoot!.querySelector(`dimac-request-form[type="${type}"]`);
    expect(page).toBeInstanceOf(LiteElement);
    expect(form?.shadowRoot?.querySelector("form")).toBeTruthy();
    page.remove();
  });
});
