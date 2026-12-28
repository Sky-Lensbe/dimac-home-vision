import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const script = fileURLToPath(new URL("../scripts/lighthouse-summary.js", import.meta.url));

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
