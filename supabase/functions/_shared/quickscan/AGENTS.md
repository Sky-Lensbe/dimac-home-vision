# Quickscan shared code

- Acute safety (SAFE-01/02) text and sources live only in `_shared/quickscan/safety235.ts` and are frozen into the 2.3.5 `v235` extension; 2.3.5 and 2.3.6 presentation suppress the whole commercial block (prices, CTA/compare/alternative links, drone) while the stored recommendation and reason code stay unchanged for DIMAC.
- Deploy `quickscan-submit` only after the live frontend dispatches the new report version, so no visitor sees a report version the browser cannot render.

- New 2.3.6 reports run frozen `composeReport235` decisions followed by prose-only `content236.ts`; `presentation236.ts` reads snapshots without recalculation, preserving historical content.
- Dispatch stored 2.3.6 PDFs through `render236.ts` in browser and server; its frozen-layout fork permits new prose, role labels and official safety links without altering older renderers.

- 2.3.7 changes presentation only: `composeReport236` freezes 2.3.6 prose and `composeReport` changes only the version; online 2.3.7, paragraph helpers and `render237` are isolated so historical dependencies are not edited.
- `quickscan-submit` uses `composeReport` after verified live 2.3.7 frontend/PDF support; keep `composeReport236` frozen for historical compatibility, preventing silent changes to older reports.

- 2.3.8 runs frozen `composeReport237` and then prose-only `content238.ts` (central FRAG answer fragments); `presentation238`, `render238` and `quickscan-report238` are forks so 2.3.7 and older output never changes.
- `quickscan-submit` composes 2.3.8 and validates with `classifySubmission`: a missing V01 is tolerated only without a client questionVersion and before the 2.3.6 cutover, so new incomplete sessions are never accepted as old ones.
- `quickscan-submit/responses.ts` records the classified questionnaire version per submission and stores every normalized answer, so open old sessions finish honestly and new ventilation answers are never dropped.

- Acute admission uses `safety239.ts` in wizard, submit handler and `report239.ts` before any report, persistence or mail; keep frozen engine/snapshot instructions unchanged to preserve historical results.
- The 2.3.9 online/PDF adapters delegate layout to frozen 2.3.8 through a cloned version gate only; this keeps pagination and stored prose identical while browser/server/dashboard selectors explicitly recognize 2.3.9.

- The web material layer is centralized in shared CSS tokens, with route styles consuming those roles; acute admission warnings remain opaque and motion-free so decoration never weakens urgency.

- 2.4.0 runs frozen `composeReport239` and then prose-only `content240.ts`; all answer-dependent expert prose lives in `knowledge/library240.ts` (shared mechanisms explained once, unknowns as research points, one central closing disclaimer) so texts stay consistent between web and PDF and decisions never change.
- `send-report.ts` and `quickscan-submit` stay on 2.3.9 until 2.4.0 is approved: Lovable auto-deploys edge functions when their imports change, so do not touch server-imported files during preview work.
- 2.4.0 stores building-part blocks, the action plan and chapter titles in `v240` (parts/plan/chapters); `render240.ts` and `quickscan-report240.ts` render chapters 01–09 from that model only, so web and PDF show the same blocks without recomposition.

- PDF adapters share immutable brand assets; bundled fonts/art and historical renderer layouts stay frozen.
- Version 2.3.4 browser and PDF presentation share `presentation234.ts`, which clones stored prose without recalculation; historical versions bypass it so editorial changes never mutate snapshots or decisions.

- The next questionnaire and its report live in `v237/` (bank, resolver, normalisation, context layer, inactive `submit237.ts`) and `pdf/render241.ts`; no deployed function may import them until `docs/quickscan-2.3.7-activering.patch` is applied with approval, because Lovable deploys a function when its import chain changes. `test/fixtures/quickscan-active-chain-hashes.json` guards that chain.
- A new questionnaire version projects its answers onto the frozen answer model (`toLegacy`) instead of editing `engine.ts`; anything the old model cannot express is report-only context, so equivalent input keeps identical decisions and no answer disappears.
- Activation order is fixed: first publish report 2.4.1 support with the old default questions, then deploy the compatible server, and only after verification make the new questions the default; a new question version must never run against a server that does not accept it.
- Wording fixes for a new report version go in a prose-only pass after the frozen composition (`v237/content241.ts`), never in the frozen library, so decisions and historical reports stay identical.
- Report 2.4.1 document cards, the planned-works sentence of the conclusion and the future plan phases are written from the real 2.3.7 answers by `v237/personal241.ts`, after the frozen composition and prose pass; it never reads or changes a decision, so answers the 2.3.6 projection drops or folds (inspection report, works without an old equivalent) cannot contradict the context blocks.
- An answer a new questionnaire asks on a route the frozen conditions do not know is kept visible only through the explicit list in `v237/visibility241.ts` (one synchronous composition, restored afterwards); scored answers join that list only after approval, because the frozen resolver otherwise drops them silently before scoring.
- A rule change for a new questionnaire lives in its own versioned module (`v237/rules235.ts`) that only decides which existing value the frozen model receives, and the report carries that rule version; `engine.ts` and its `RULE_VERSION` stay frozen so production and stored reports keep their decisions.
