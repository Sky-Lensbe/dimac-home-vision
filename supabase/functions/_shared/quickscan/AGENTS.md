# Quickscan shared code

- Acute safety (SAFE-01/02) text and sources live only in `_shared/quickscan/safety235.ts` and are frozen into the 2.3.5 `v235` extension; 2.3.5 and 2.3.6 presentation suppress the whole commercial block (prices, CTA/compare/alternative links, drone) while the stored recommendation and reason code stay unchanged for DIMAC.
- Deploy `quickscan-submit` only after the live frontend dispatches the new report version, so no visitor sees a report version the browser cannot render.

- New 2.3.6 reports run frozen `composeReport235` decisions followed by prose-only `content236.ts`; `presentation236.ts` reads snapshots without recalculation, preserving historical content.
- Dispatch stored 2.3.6 PDFs through `render236.ts` in browser and server; its frozen-layout fork permits new prose, role labels and official safety links without altering older renderers.

- Until effective 2.3.6 frontend publication is verified, `quickscan-submit` imports `composeReport235`; switching to `composeReport` is the explicit release step, preventing best-effort repository auto-deploy from exposing an unsupported version.
