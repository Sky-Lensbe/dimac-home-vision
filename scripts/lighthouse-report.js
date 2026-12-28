import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { jsPDF } from "jspdf";
import { categories, difference, formatOverview, readBaseline, readResults } from "./lighthouse-data.js";

const manifestPath = process.argv[2] || ".lighthouseci/manifest.json";
const configPath = process.argv[3] || ".lighthouserc.json";
const outputDir = process.argv[4] || ".lighthouseci";
const baselinePath = process.argv[5];
const { config, pages } = await readResults(manifestPath, configPath);

function measurementOf(report) {
  const settings = report.configSettings;
  if (!report.lighthouseVersion || !settings?.formFactor || !settings.screenEmulation || !settings.throttling) {
    throw new Error("Lighthouse-versie of mobiele meetinstellingen ontbreken.");
  }
  const screen = settings.screenEmulation;
  const throttle = settings.throttling;
  const { extraHeaders, ...otherSettings } = settings;
  const ordered = (value) => {
    if (Array.isArray(value)) return value.map(ordered);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, ordered(value[key])]));
  };
  return {
    lighthouseVersion: report.lighthouseVersion,
    chromeMajor: report.environment?.hostUserAgent?.match(/(?:Headless)?Chrome\/(\d+)/)?.[1] || null,
    settingsDigest: createHash("sha256").update(JSON.stringify(ordered(otherSettings))).digest("hex"),
    hasCustomHeaders: !!extraHeaders && Object.keys(extraHeaders).length > 0,
    formFactor: settings.formFactor,
    screen: { mobile: screen.mobile, width: screen.width, height: screen.height, deviceScaleFactor: screen.deviceScaleFactor, disabled: screen.disabled },
    throttlingMethod: settings.throttlingMethod,
    throttling: {
      rttMs: throttle.rttMs, throughputKbps: throttle.throughputKbps,
      requestLatencyMs: throttle.requestLatencyMs, downloadThroughputKbps: throttle.downloadThroughputKbps,
      uploadThroughputKbps: throttle.uploadThroughputKbps, cpuSlowdownMultiplier: throttle.cpuSlowdownMultiplier,
    },
    numberOfRuns: config.ci.collect.numberOfRuns,
  };
}

let measurement;
let capturedAt;
const reports = new Map();
for (const page of pages) {
  if (!page.jsonPath) throw new Error(`Lighthouse-rapportbestand ontbreekt voor ${page.path}.`);
  const report = JSON.parse(await readFile(page.jsonPath, "utf8"));
  if (!report.audits || !report.categories || !report.fetchTime || Number.isNaN(Date.parse(report.fetchTime))) {
    throw new Error(`Lighthouse-rapport voor ${page.path} is onvolledig.`);
  }
  const current = measurementOf(report);
  if (current.formFactor !== "mobile" || current.screen.mobile !== true || current.screen.disabled !== false) {
    throw new Error(`Lighthouse-meting voor ${page.path} is niet mobiel.`);
  }
  if (measurement && JSON.stringify(current) !== JSON.stringify(measurement)) {
    throw new Error("Lighthouse-rapporten gebruiken verschillende meetinstellingen.");
  }
  measurement = current;
  capturedAt ||= report.fetchTime;
  reports.set(page.path, report);
}

const baseline = baselinePath ? JSON.parse(await readFile(baselinePath, "utf8")) : undefined;
const comparison = readBaseline(baseline, measurement);
const run = {
  id: process.env.GITHUB_RUN_ID || "lokaal",
  commit: process.env.GITHUB_SHA || "onbekend",
  branch: process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || "lokaal",
  event: process.env.GITHUB_EVENT_NAME || "lokaal",
  capturedAt: capturedAt || "onbekend",
};
const result = {
  version: 1,
  run,
  measurement,
  pages: pages.map(({ path, scores }) => ({ path, scores })),
};
await writeFile(join(outputDir, "lighthouse-resultaat.json"), JSON.stringify(result, null, 2));
await writeFile(join(outputDir, "lighthouse-overzicht.md"), formatOverview(pages, comparison));

const color = (score) => score >= 90 ? [8, 132, 83] : score >= 50 ? [196, 105, 5] : [196, 54, 45];
function renderPdf(selectedPages, detailed = false) {
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: false });
  pdf.setProperties({ title: "DIMAC Lighthouse - mobiel", subject: "Mobiele Lighthouse-meting en vergelijking" });
  const pageCount = Math.ceil(selectedPages.length / 4);
  for (let index = 0; index < pageCount; index++) {
    if (index) pdf.addPage();
    pdf.setFillColor(246, 248, 250);
    pdf.rect(0, 0, 297, 210, "F");
    pdf.setFillColor(19, 27, 34);
    pdf.rect(0, 0, 297, 34, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text("DIMAC  /  Lighthouse mobiel", 12, 12);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(pdf.splitTextToSize(`Branch: ${run.branch}  |  Commit: ${run.commit.slice(0, 12)}  |  Run: ${run.id}  |  Meting: ${run.capturedAt}`, 272)[0], 12, 19);
    const caption = comparison.run
      ? `Verschil t.o.v. run ${comparison.run.id} (${comparison.run.commit.slice(0, 12)}). Kleine verschillen kunnen meetvariatie zijn.`
      : comparison.reason;
    pdf.text(pdf.splitTextToSize(caption, 272)[0], 12, 26);

    for (const [row, page] of selectedPages.slice(index * 4, index * 4 + 4).entries()) {
      const y = 40 + row * 37;
      pdf.setTextColor(32, 43, 53);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.text(pdf.splitTextToSize(page.path, 270)[0], 12, y + 3);
      for (const [column, category] of categories.entries()) {
        const x = 12 + column * 69;
        const score = page.scores[category.id];
        const previous = comparison.pages.get(page.path)?.[category.id];
        const delta = difference(score, previous);
        const tint = color(score);
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(x, y + 6, 65, 27, 2, 2, "F");
        pdf.setTextColor(83, 95, 106);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.text(category.label, x + 3, y + 12);
        pdf.setTextColor(...tint);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(16);
        pdf.text(String(score), x + 3, y + 22);
        pdf.setTextColor(83, 95, 106);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.text(delta === null ? "Geen eerdere score" : `Vorige: ${previous}`, x + 20, y + 21);
        if (delta !== null) {
          pdf.setTextColor(...(Number(delta) > 0 ? [8, 132, 83] : Number(delta) < 0 ? [196, 54, 45] : [83, 95, 106]));
          pdf.setFont("helvetica", "bold");
          pdf.text(delta, x + 61, y + 21, { align: "right" });
        }
        pdf.setFillColor(227, 231, 234);
        pdf.rect(x + 3, y + 27, 59, 2, "F");
        if (score > 0) {
          pdf.setFillColor(...tint);
          pdf.rect(x + 3, y + 27, 59 * score / 100, 2, "F");
        }
        if (previous !== undefined) {
          pdf.setDrawColor(31, 42, 52);
          pdf.setLineWidth(0.6);
          pdf.line(x + 3 + 59 * previous / 100, y + 26, x + 3 + 59 * previous / 100, y + 30);
        }
      }
    }
    if (detailed) {
      const report = reports.get(selectedPages[0].path);
      pdf.setTextColor(32, 43, 53);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("Belangrijkste metingen", 12, 88);
      const metrics = [
        ["First Contentful Paint", "first-contentful-paint"],
        ["Largest Contentful Paint", "largest-contentful-paint"],
        ["Total Blocking Time", "total-blocking-time"],
        ["Cumulative Layout Shift", "cumulative-layout-shift"],
      ];
      metrics.forEach(([label, id], column) => {
        const x = 12 + column * 69;
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(x, 92, 65, 20, 2, 2, "F");
        pdf.setTextColor(83, 95, 106);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.text(label, x + 3, 99);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.setTextColor(32, 43, 53);
        pdf.text(report.audits[id]?.displayValue || "Niet beschikbaar", x + 3, 107);
      });
      pdf.setTextColor(32, 43, 53);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("Aandachtspunten uit Lighthouse", 12, 124);
      const metricIds = new Set(metrics.map(([, id]) => id));
      const groups = categories.map(({ id, label }) =>
        (report.categories[id]?.auditRefs || [])
          .map((ref) => ({ ref, audit: report.audits[ref.id], label }))
          .filter(({ ref, audit }) =>
            audit && typeof audit.score === "number" && audit.score < 0.9 && audit.title &&
            !metricIds.has(audit.id) && !["informative", "notApplicable", "manual"].includes(audit.scoreDisplayMode) &&
            (ref.weight > 0 || audit.displayValue),
          )
          .sort((a, b) => Number(b.ref.weight > 0) - Number(a.ref.weight > 0)),
      );
      const findings = [];
      while (findings.length < 5 && groups.some((group) => group.length)) {
        for (const group of groups) {
          if (group.length && findings.length < 5) findings.push(group.shift());
        }
      }
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      if (!findings.length) pdf.text("Geen aandachtspunten gevonden in de geselecteerde audits.", 12, 133);
      findings.forEach(({ audit, label }, position) => {
        const text = `${label}: ${audit.title}${audit.displayValue ? ` - ${audit.displayValue}` : ""}`;
        pdf.text(pdf.splitTextToSize(text, 270).slice(0, 2), 12, 133 + position * 10);
      });
    }
    pdf.setTextColor(83, 95, 106);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text("Scores 0-100  |  Groen: 90+  |  Oranje: 50-89  |  Rood: 0-49  |  Markering: vorige score", 12, 197);
    pdf.text("Mobiele labmeting; de site staat standaard op noindex, wat SEO kan verlagen.", 12, 203);
    pdf.text(`${index + 1} / ${pageCount}`, 285, 203, { align: "right" });
  }
  return Buffer.from(pdf.output("arraybuffer"));
}
await writeFile(join(outputDir, "lighthouse-overzicht.pdf"), renderPdf(pages));
for (const [index, page] of pages.entries()) {
  await writeFile(join(outputDir, `lighthouse-pagina-${String(index + 1).padStart(2, "0")}.pdf`), renderPdf([page], true));
}
console.log(`Lighthouse-PDF en overzicht geschreven naar ${outputDir}.`);
