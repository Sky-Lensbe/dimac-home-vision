# Quickscan shared code

- Acute safety (SAFE-01/02) text and sources live only in `_shared/quickscan/safety235.ts` and are frozen into the 2.3.5 `v235` extension; 2.3.5 presentation suppresses the whole commercial block (prices, CTA/compare/alternative links, drone) while the stored recommendation and reason code stay unchanged for DIMAC.
- Deploy `quickscan-submit` only after the live frontend dispatches the new report version, so no visitor sees a report version the browser cannot render.
