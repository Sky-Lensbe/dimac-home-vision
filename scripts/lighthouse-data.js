import { readFile } from "node:fs/promises";

export const categories = [
  { id: "performance", label: "Prestaties" },
  { id: "accessibility", label: "Toegankelijkheid" },
  { id: "best-practices", label: "Best practices" },
  { id: "seo", label: "SEO" },
];

const route = (url) => {
  const parsed = new URL(url);
  return parsed.pathname + parsed.search;
};

export async function readResults(manifestPath, configPath) {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const routes = config.ci.collect.url.map(route);
  if (!routes.length) throw new Error("Geen pagina's in Lighthouse-configuratie.");
  if (new Set(routes).size !== routes.length) throw new Error("Dubbele pagina in Lighthouse-configuratie.");
  if (!Array.isArray(manifest)) throw new Error("Ongeldig Lighthouse-manifest.");

  const results = new Map();
  for (const entry of manifest.filter((item) => item.isRepresentativeRun)) {
    const path = route(entry.url);
    if (!routes.includes(path) || results.has(path)) throw new Error(`Onverwachte of dubbele Lighthouse-pagina: ${path}`);
    const scores = {};
    for (const { id } of categories) {
      const value = entry.summary?.[id];
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
        throw new Error(`Ongeldige Lighthouse-score voor ${id} op ${path}.`);
      }
      scores[id] = Math.round(value * 100);
    }
    results.set(path, { path, scores, jsonPath: entry.jsonPath });
  }
  const pages = routes.map((path) => {
    if (!results.has(path)) throw new Error(`Lighthouse-rapport ontbreekt voor ${path}.`);
    return results.get(path);
  });
  return { config, pages };
}

export function readBaseline(baseline, measurement) {
  if (!baseline) return { pages: new Map(), reason: "Geen eerdere meting beschikbaar." };
  if (baseline.version !== 1 || !Array.isArray(baseline.pages) || !baseline.measurement ||
      typeof baseline.run?.id !== "string" || !baseline.run.id || typeof baseline.run.commit !== "string") {
    throw new Error("Ongeldig Lighthouse-vergelijkingsrapport.");
  }
  const pages = new Map();
  for (const page of baseline.pages) {
    if (typeof page.path !== "string" || pages.has(page.path)) throw new Error("Ongeldige pagina in Lighthouse-vergelijkingsrapport.");
    for (const { id } of categories) {
      if (!Number.isInteger(page.scores?.[id]) || page.scores[id] < 0 || page.scores[id] > 100) {
        throw new Error(`Ongeldige eerdere Lighthouse-score voor ${id} op ${page.path}.`);
      }
    }
    pages.set(page.path, page.scores);
  }
  if (measurement.hasCustomHeaders || baseline.measurement.hasCustomHeaders) {
    return { pages: new Map(), reason: "Metingen met aangepaste headers worden niet automatisch vergeleken." };
  }
  if (JSON.stringify(baseline.measurement) !== JSON.stringify(measurement)) {
    return { pages: new Map(), reason: "Vorige meting gebruikt andere Lighthouse-instellingen of versie." };
  }
  return { pages, run: baseline.run };
}

export function difference(current, previous) {
  if (previous === undefined) return null;
  const delta = current - previous;
  return `${delta > 0 ? "+" : ""}${delta}`;
}

export function formatOverview(pages, comparison = { pages: new Map() }) {
  const rows = pages.map(({ path, scores }) => {
    const label = path.replaceAll("\\", "\\\\").replaceAll("|", "\\|").replaceAll("`", "\\`");
    const values = categories.map(({ id }) => {
      const points = scores[id];
      const delta = difference(points, comparison.pages.get(path)?.[id]);
      return `${points >= 90 ? "🟢" : points >= 50 ? "🟠" : "🔴"} ${points}${delta === null ? "" : ` (${delta})`}`;
    });
    return `| \`${label}\` | ${values.join(" | ")} |`;
  });
  const comparisonText = comparison.run
    ? `Verschil tussen haakjes ten opzichte van Lighthouse-run ${comparison.run.id} (commit ${comparison.run.commit.slice(0, 12)}). Kleine verschillen kunnen meetvariatie zijn; een pagina zonder verschil is nieuw in het overzicht.`
    : comparison.reason;
  return [
    "## Lighthouse — mobiel",
    "",
    "| Pagina | Prestaties | Toegankelijkheid | Best practices | SEO |",
    "| :--- | ---: | ---: | ---: | ---: |",
    ...rows,
    "",
    ...(comparisonText ? [comparisonText, ""] : []),
    "Scores van de representatieve meting per pagina. Download de PDF en de volledige HTML- en JSON-rapporten via het artifact **lighthouse-results**. De genummerde pagina-PDF's volgen de volgorde van de tabel.",
    "",
    "De site staat standaard op `noindex`; dit kan de SEO-score verlagen.",
    "",
  ].join("\n");
}
