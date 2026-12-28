import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const script = fileURLToPath(new URL("../scripts/lighthouse-summary.js", import.meta.url));
const reportScript = fileURLToPath(new URL("../scripts/lighthouse-report.js", import.meta.url));

async function setup(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "dimac-lighthouse-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(path.join(dir, "config.json"), JSON.stringify({
    ci: { collect: { url: ["http://localhost/", "http://localhost/woningscan/"] } },
  }));
  return async (manifest) => {
    await writeFile(path.join(dir, "manifest.json"), JSON.stringify(manifest));
    return execute(process.execPath, [script, "manifest.json", "config.json"], { cwd: dir });
  };
}

const entry = (url, summary, isRepresentativeRun = true) => ({ url, summary, isRepresentativeRun });
const scores = { performance: 0.91, accessibility: 0.75, "best-practices": 1, seo: 0.42 };

test("Lighthouse gebruikt mobiele scoring en een ingeschakeld mobiel scherm", async () => {
  const config = JSON.parse(await readFile(new URL("../.lighthouserc.json", import.meta.url), "utf8"));
  const { formFactor, screenEmulation } = config.ci.collect.settings;
  assert.equal(formFactor, "mobile");
  assert.equal(screenEmulation.mobile, true);
  assert.equal(screenEmulation.disabled, false);
  assert.ok(screenEmulation.width > 0 && screenEmulation.width <= 500);
});

test("het overzicht toont de representatieve scores per geconfigureerde pagina", async (t) => {
  const run = await setup(t);
  const { stdout } = await run([
    entry("http://localhost:1234/woningscan/", scores),
    entry("http://localhost:1234/", { ...scores, performance: 0.1 }, false),
    entry("http://localhost:1234/", scores),
  ]);
  assert.match(stdout, /## Lighthouse — mobiel/);
  assert.match(stdout, /\| `\/` \| 🟢 91 \| 🟠 75 \| 🟢 100 \| 🔴 42 \|/);
  assert.match(stdout, /\| `\/woningscan\/` \| 🟢 91 \| 🟠 75 \| 🟢 100 \| 🔴 42 \|/);
  assert.ok(stdout.indexOf("`/`") < stdout.indexOf("`/woningscan/`"));
  assert.doesNotMatch(stdout, /🔴 10/);
  assert.match(stdout, /lighthouse-results/);
});

test("ontbrekende pagina's, dubbele metingen en ongeldige scores geven een fout", async (t) => {
  const run = await setup(t);
  const home = entry("http://localhost:1234/", scores);
  const scan = entry("http://localhost:1234/woningscan/", scores);
  await assert.rejects(run([home]), /rapport ontbreekt/);
  await assert.rejects(run([home, home, scan]), /dubbele Lighthouse-pagina/);
  await assert.rejects(run([home, entry(scan.url, { ...scores, seo: null })]), /Ongeldige Lighthouse-score/);
});

async function reportFixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "dimac-lighthouse-pdf-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { ci: { collect: { url: ["http://localhost/", "http://localhost/woningscan/"], numberOfRuns: 3 } } };
  await writeFile(path.join(dir, "config.json"), JSON.stringify(config));
  const report = {
    lighthouseVersion: "13.9.0",
    fetchTime: "2026-12-28T19:28:52.385Z",
    configSettings: {
      formFactor: "mobile",
      screenEmulation: { mobile: true, disabled: false, width: 412, height: 823, deviceScaleFactor: 1.75 },
      throttlingMethod: "simulate",
      throttling: { rttMs: 150, throughputKbps: 1638, cpuSlowdownMultiplier: 4 },
    },
    audits: {
      "first-contentful-paint": { displayValue: "1.0 s" },
      "largest-contentful-paint": { displayValue: "2.0 s" },
      "total-blocking-time": { displayValue: "100 ms" },
      "cumulative-layout-shift": { displayValue: "0" },
      "color-contrast": { id: "color-contrast", score: 0, title: "Contrast verbeteren" },
    },
    categories: { accessibility: { auditRefs: [{ id: "color-contrast", weight: 7 }] } },
  };
  const reportPath = path.join(dir, "result.json");
  await writeFile(reportPath, JSON.stringify(report));
  const writeManifest = async (homeScores) => {
    await writeFile(path.join(dir, "manifest.json"), JSON.stringify([
      { ...entry("http://localhost:1234/", homeScores), jsonPath: reportPath },
      { ...entry("http://localhost:1234/woningscan/", scores), jsonPath: reportPath },
    ]));
  };
  const run = async (baseline) => execute(process.execPath, [
    reportScript, "manifest.json", "config.json", dir, ...(baseline ? [baseline] : []),
  ], {
    cwd: dir,
    env: { ...process.env, GITHUB_RUN_ID: "123", GITHUB_SHA: "abc123", GITHUB_REF_NAME: "main", GITHUB_EVENT_NAME: "push" },
  });
  await writeManifest(scores);
  return { dir, report, reportPath, writeManifest, run };
}

test("mobiele PDF-rapporten en overzicht tonen betrouwbare verschillen per pagina", async (t) => {
  const { dir, writeManifest, run } = await reportFixture(t);
  await run();
  const first = await readFile(path.join(dir, "lighthouse-overzicht.md"), "utf8");
  assert.match(first, /Geen eerdere meting beschikbaar/);
  await copyFile(path.join(dir, "lighthouse-resultaat.json"), path.join(dir, "vorig.json"));
  await writeManifest({ ...scores, performance: 0.81, accessibility: 0.9 });
  await run("vorig.json");

  const overview = await readFile(path.join(dir, "lighthouse-overzicht.md"), "utf8");
  assert.match(overview, /`\/` \| 🟠 81 \(-10\) \| 🟢 90 \(\+15\)/);
  assert.match(overview, /Lighthouse-run 123/);
  const pdf = await readFile(path.join(dir, "lighthouse-overzicht.pdf"), "latin1");
  assert.match(pdf, /^%PDF-/);
  assert.match(pdf, /Vorige: 91/);
  assert.match(pdf, /\(-10\)/);
  assert.match(pdf, /\(\+15\)/);
  const detail = await readFile(path.join(dir, "lighthouse-pagina-01.pdf"), "latin1");
  assert.match(detail, /Largest Contentful Paint/);
  assert.match(detail, /Contrast verbeteren/);
  assert.match(await readFile(path.join(dir, "lighthouse-pagina-02.pdf"), "latin1"), /^%PDF-/);
});

test("verschillende meetinstellingen worden niet als vergelijkbare scores getoond", async (t) => {
  const { dir, report, reportPath, run } = await reportFixture(t);
  await run();
  await copyFile(path.join(dir, "lighthouse-resultaat.json"), path.join(dir, "vorig.json"));
  report.lighthouseVersion = "14.0.0";
  await writeFile(reportPath, JSON.stringify(report));
  await run("vorig.json");
  const overview = await readFile(path.join(dir, "lighthouse-overzicht.md"), "utf8");
  assert.match(overview, /andere Lighthouse-instellingen of versie/);
  assert.doesNotMatch(overview, /Lighthouse-run 123/);
});

test("aangepaste headers worden niet opgeslagen of automatisch vergeleken", async (t) => {
  const { dir, report, reportPath, run } = await reportFixture(t);
  await run();
  await copyFile(path.join(dir, "lighthouse-resultaat.json"), path.join(dir, "vorig.json"));
  report.configSettings.extraHeaders = { Authorization: "private-value" };
  await writeFile(reportPath, JSON.stringify(report));
  await run("vorig.json");
  assert.match(await readFile(path.join(dir, "lighthouse-overzicht.md"), "utf8"), /aangepaste headers/);
  assert.doesNotMatch(await readFile(path.join(dir, "lighthouse-resultaat.json"), "utf8"), /private-value/);
});

test("ongeldige vergelijkingsgegevens of ontbrekende rapporten geven een fout", async (t) => {
  const { dir, report, reportPath, run } = await reportFixture(t);
  await run();
  const prior = JSON.parse(await readFile(path.join(dir, "lighthouse-resultaat.json"), "utf8"));
  prior.pages[0].scores.performance = 101;
  await writeFile(path.join(dir, "vorig.json"), JSON.stringify(prior));
  await assert.rejects(run("vorig.json"), /Ongeldige eerdere Lighthouse-score/);
  report.configSettings.screenEmulation.mobile = false;
  await writeFile(reportPath, JSON.stringify(report));
  await assert.rejects(run(), /is niet mobiel/);
});
