import { afterAll, beforeAll, vi } from "vitest";
import { render } from "lit-html";
import type { QuickscanReport } from "@/lib/quickscan";

export function setupLiteReport() {
  let style: HTMLStyleElement;
  let reportView: typeof import("@/lite/quickscan-report").reportView;

  beforeAll(async () => {
    style = document.createElement("style");
    style.id = "dimac-shared-styles";
    style.textContent = ":host { display: block; }";
    document.head.append(style);
    vi.stubGlobal("CSSStyleSheet", class { replaceSync() {} });
    ({ reportView } = await import("@/lite/quickscan-report"));
  });

  afterAll(() => {
    style.remove();
    vi.unstubAllGlobals();
  });

  return (report: QuickscanReport, reportNumber: string) => {
    const container = document.createElement("div");
    render(reportView(report, reportNumber), container);
    return container;
  };
}
