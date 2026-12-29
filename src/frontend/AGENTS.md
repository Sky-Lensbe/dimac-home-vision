# Online report presentation

- Render dynamic report vector fragments with the existing lit-html svg tag, not html, so SVG children retain their namespace without changing the shared PDF art.
- Keep report diagram text in normal document flow; observe icon centers for connectors so responsive geometry never changes snapshot data or PDF rendering.

# V14.1 pages

- Public pages are the V14.1 single-entry frontend in `src/frontend/v14` (addresses and per-page metadata only in `paths.js`; the build writes one HTML file per address) so every URL stays indexable without a hash router; only `/admin` keeps the Lit page components.
