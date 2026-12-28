# Online report presentation

- Render dynamic report vector fragments with the existing lit-html svg tag, not html, so SVG children retain their namespace without changing the shared PDF art.
- Keep report diagram text in normal document flow; observe icon centers for connectors so responsive geometry never changes snapshot data or PDF rendering.

# V11 pages

- V11 pages (`/`, `/renovaties/*`, `/woningscan`) are shadow-scoped `V11Element`s (`src/frontend/v11`, route style `v11`, no site shell) with media in `src/media/v11` under own budgets and routes from `src/data/renovaties.json`; forms reuse contact-submit, so the design never leaks into Quickscan, admin or legal pages.
- `v11-*.css` keeps the approved cascade order (`.v11root` = html, `.v11` = body); behaviour modules load after first paint to stay inside the page JavaScript budget.
