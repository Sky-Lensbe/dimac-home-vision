/**
 * Controleert de build-uitvoer (dist) tegen de permanente resourcebudgetten.
 * Gebruik: npm run build && npm run check:budgets
 * Faalt met exitcode 1 zodra een budget overschreden is; de publicatie stopt dan.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { DIST_BUDGETS } from "./resource-budgets.js";

const dist = path.resolve(process.argv[2] ?? "dist");
const kb = (bytes) => `${Math.round(bytes / 1000)} kB`;
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(child));
    else out.push({ file: child, size: (await stat(child)).size });
  }
  return out;
}

const files = await walk(dist);
const rel = (file) => path.relative(dist, file).split(path.sep).join("/");

const assetsTotal = files.filter(({ file }) => rel(file).startsWith("assets/")).reduce((sum, { size }) => sum + size, 0);
check(assetsTotal <= DIST_BUDGETS.assetsDirBytes, `dist/assets is ${kb(assetsTotal)}, maximaal ${kb(DIST_BUDGETS.assetsDirBytes)}`);

const v14 = files.some(({ file }) => rel(file).startsWith("media/v14/"));
const mediaLimit = v14 ? DIST_BUDGETS.v14MediaDirBytes : DIST_BUDGETS.mediaDirBytes;
const mediaTotal = files.filter(({ file }) => rel(file).startsWith("media/")).reduce((sum, { size }) => sum + size, 0);
check(mediaTotal <= mediaLimit, `dist/media is ${kb(mediaTotal)}, maximaal ${kb(mediaLimit)}`);

for (const { file, size } of files) {
  const name = rel(file);
  if (name.endsWith(".map")) continue;
  check(size <= DIST_BUDGETS.maxSingleFileBytes, `${name} is ${kb(size)}, maximaal ${kb(DIST_BUDGETS.maxSingleFileBytes)} per bestand`);
  if (name.endsWith(".css")) check(size <= DIST_BUDGETS.cssFileBytes, `${name} is ${kb(size)}, maximaal ${kb(DIST_BUDGETS.cssFileBytes)}`);
  if (name.endsWith(".html")) check(size <= DIST_BUDGETS.htmlFileBytes, `${name} is ${kb(size)}, maximaal ${kb(DIST_BUDGETS.htmlFileBytes)}`);
}

const manifest = JSON.parse(await readFile(path.join(dist, "frontend/page-manifest.json"), "utf8"));
const sizeOf = new Map(files.map(({ file, size }) => [`/${rel(file)}`, size]));
const report = [];
for (const [page, entry] of Object.entries(manifest)) {
  const initial = [entry.file, ...entry.imports];
  const total = initial.reduce((sum, file) => sum + (sizeOf.get(file) ?? 0), 0);
  const budget = DIST_BUDGETS.pageJsBytes[page] ?? DIST_BUDGETS.pageJsBytes.default;
  report.push(`${page}: ${kb(total)} / ${kb(budget)}`);
  check(total <= budget, `pagina "${page}" laadt ${kb(total)} JavaScript bij het openen, maximaal ${kb(budget)}`);
  for (const file of initial) {
    check(sizeOf.has(file), `pagina "${page}" verwijst naar ontbrekend bestand ${file}`);
    check(!DIST_BUDGETS.lazyOnlyChunks.some((pattern) => pattern.test(path.basename(file))),
      `pagina "${page}" laadt ${path.basename(file)} direct; deze module mag alleen op aanvraag laden`);
  }
}

console.log(`dist/assets: ${kb(assetsTotal)} / ${kb(DIST_BUDGETS.assetsDirBytes)}`);
console.log(`dist/media: ${kb(mediaTotal)} / ${kb(mediaLimit)}`);
console.log(`Eerste JavaScript per pagina — ${report.join("; ")}`);
if (failures.length) {
  console.error(`\nResourcebudget overschreden (${failures.length}):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("Alle resourcebudgetten van de build zijn gehaald.");
