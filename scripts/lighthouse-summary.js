import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile(process.argv[2] || ".lighthouseci/manifest.json", "utf8"));
const config = JSON.parse(await readFile(process.argv[3] || ".lighthouserc.json", "utf8"));
const route = (url) => {
  const parsed = new URL(url);
  return parsed.pathname + parsed.search;
};
const routes = config.ci.collect.url.map(route);
if (new Set(routes).size !== routes.length) throw new Error("Dubbele pagina in Lighthouse-configuratie.");
if (!Array.isArray(manifest)) throw new Error("Ongeldig Lighthouse-manifest.");

const results = new Map();
for (const entry of manifest.filter((item) => item.isRepresentativeRun)) {
  const path = route(entry.url);
  if (!routes.includes(path) || results.has(path)) throw new Error(`Onverwachte of dubbele Lighthouse-pagina: ${path}`);
  results.set(path, entry.summary);
}

const score = (summary, category, path) => {
  const value = summary?.[category];
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Ongeldige Lighthouse-score voor ${category} op ${path}.`);
  }
  const points = Math.round(value * 100);
  return `${points >= 90 ? "🟢" : points >= 50 ? "🟠" : "🔴"} ${points}`;
};

const rows = routes.map((path) => {
  if (!results.has(path)) throw new Error(`Lighthouse-rapport ontbreekt voor ${path}.`);
  const summary = results.get(path);
  const label = path.replaceAll("\\", "\\\\").replaceAll("|", "\\|").replaceAll("`", "\\`");
  return `| \`${label}\` | ${["performance", "accessibility", "best-practices", "seo"].map((category) => score(summary, category, path)).join(" | ")} |`;
});

console.log([
  "## Lighthouse — mobiel",
  "",
  "| Pagina | Prestaties | Toegankelijkheid | Best practices | SEO |",
  "| :--- | ---: | ---: | ---: | ---: |",
  ...rows,
  "",
  "Scores van de representatieve meting per pagina. Download de volledige HTML- en JSON-rapporten via het artifact **lighthouse-results**.",
  "",
  "De site staat standaard op `noindex`; dit kan de SEO-score verlagen.",
  "",
].join("\n"));
