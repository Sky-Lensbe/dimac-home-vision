import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { render } from "lit-html";
import { composeReport } from "../../supabase/functions/_shared/quickscan/report";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

beforeAll(() => {
  document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
  vi.stubGlobal("CSSStyleSheet", class {
    replaceSync() {}
    async replace() { return this; }
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
});

describe("Lite Quickscan report", () => {
  it("shows stored versioned analysis, actions and recommendation without mutating the snapshot", async () => {
    const { reportView } = await import("@/lite/quickscan-report");
    const report = composeReport({
      Q01: "eigenaar", Q02: "open", Q03: "1945-1969", R01: "nooit", Q04: ["geen"],
      Q14: "oud", Q24: "vochtplekken", Q25: ["kelder"], Q26: "regelmatig",
      Q30: "geen", Q34: "f", H01: ["mazout"], Q46: ["dak", "isolatie"], Q48: "ja", Q49: "3m",
    });
    const before = structuredClone(report);
    const container = document.createElement("div");
    render(reportView(report, "QS-20261128-ABCDEFGH"), container);
    expect(container.querySelectorAll(".report-page")).toHaveLength(3);
    expect(container.querySelector(".report-modern")).not.toBeNull();
    expect(container.textContent).toContain(report.v23.recommendation.title);
    expect(container.textContent).toContain(report.v23.domains[0].analysis);
    expect(container.textContent).toContain(report.v234.premiums.title);
    expect(report).toEqual(before);
  });

  it("uses the legacy presentation when no versioned extension exists", async () => {
    const { reportView } = await import("@/lite/quickscan-report");
    const { v23, v232, v233, v234, ...legacy } = composeReport({ Q01: "eigenaar", Q02: "gesloten" });
    const container = document.createElement("div");
    render(reportView(legacy, "QS-20261128-ABCDEFGH"), container);
    expect(container.querySelector(".report-legacy")).not.toBeNull();
    expect(container.querySelector(".report-page")).toBeNull();
    expect(container.textContent).toContain(legacy.nextStep.title);
  });

  it("renders a historical v23 snapshot without later optional extensions", async () => {
    const { reportView } = await import("@/lite/quickscan-report");
    const { v232, v233, v234, ...historical } = composeReport({ Q01: "eigenaar", Q02: "gesloten" });
    historical.reportVersion = "qs-report-2.3.1";
    const container = document.createElement("div");
    render(reportView(historical, "QS-20261128-ABCDEFGH"), container);
    expect(container.querySelectorAll(".report-page")).toHaveLength(3);
    expect(container.querySelector(".report-modern")).toBeNull();
    expect(container.textContent).toContain(historical.v23.conclusion);
    expect(container.textContent).not.toContain("Mogelijke premies en financiële ondersteuning");
    expect(container.querySelector(".report-illustration svg")).not.toBeNull();
  });

  it("restores the submit label and icon after a failed request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => "" })));
    const { loadRouteStyles } = await import("@/lite/shared");
    await loadRouteStyles("quickscan");
    await import("@/lite/elements/quickscan");
    const { supabase } = await import("@/integrations/supabase/client");
    const invoke = vi.spyOn(supabase.functions, "invoke").mockResolvedValue({
      data: { ok: false, error: "Aanvraag mislukt" }, error: null,
    });
    const element = document.createElement("dimac-quickscan") as HTMLElement & {
      stage: string;
      requestRender: () => void;
      rendered: Promise<unknown>;
    };
    document.body.append(element);
    await element.rendered;
    element.stage = "form";
    element.requestRender();
    await element.rendered;
    const form = element.shadowRoot!.querySelector("form")!;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(form.querySelector("[data-quickscan-error]")?.textContent).toBe("Aanvraag mislukt"));
    expect(invoke).toHaveBeenCalledOnce();
    expect(submit.disabled).toBe(false);
    expect(submit.querySelector(".quickscan-action__label")?.textContent).toBe("Toon mijn volledige rapport");
    expect(submit.querySelector("svg")).not.toBeNull();
    element.remove();
    invoke.mockRestore();
  });
});
