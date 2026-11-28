import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class TestStyleSheet {
  text = "";
  replaceSync(text: string) { this.text = text; }
  async replace(text: string) { this.text = text; return this; }
}

describe("Lite route styles", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("CSSStyleSheet", TestStyleSheet);
    document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.innerHTML = "";
  });

  it("waits for the route stylesheet and shares an in-flight request without loading forms on the homepage", async () => {
    let resolveResponse!: (response: { ok: boolean; text: () => Promise<string> }) => void;
    const fetch = vi.fn(() => new Promise<{ ok: boolean; text: () => Promise<string> }>((resolve) => {
      resolveResponse = resolve;
    }));
    vi.stubGlobal("fetch", fetch);
    const { loadRouteStyles } = await import("@/lite/shared");
    const first = loadRouteStyles("pages", false);
    const second = loadRouteStyles("pages", false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/lite/pages.css");
    resolveResponse({ ok: true, text: async () => ".home-hero { display: flex; }" });
    const [a, b] = await Promise.all([first, second]);
    expect(a).toHaveLength(2);
    expect(a[1]).toBe(b[1]);
  });

  it("retries a failed stylesheet and loads the shared form stylesheet only once", async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url === "/lite/admin.css" && fetch.mock.calls.filter(([path]) => path === url).length === 1) {
        return { ok: false, status: 503, text: async () => "" };
      }
      return { ok: true, status: 200, text: async () => `/* ${url} */` };
    });
    vi.stubGlobal("fetch", fetch);
    const { loadRouteStyles } = await import("@/lite/shared");
    await expect(loadRouteStyles("admin")).rejects.toThrow("HTTP 503");
    const sheets = await loadRouteStyles("admin");
    expect(sheets).toHaveLength(3);
    expect(fetch.mock.calls.filter(([path]) => path === "/lite/forms.css")).toHaveLength(1);
    expect(fetch.mock.calls.filter(([path]) => path === "/lite/admin.css")).toHaveLength(2);
  });
});
