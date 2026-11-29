import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, readdir, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { discoverPages } from "../../scripts/discover-pages.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const execute = promisify(execFile);

test("een nieuw paginacomponent en project worden automatisch gebouwd en verwijderd", async (t) => {
  const work = await mkdtemp(path.join(tmpdir(), "dimac-pages-"));
  t.after(() => rm(work, { recursive: true, force: true }));
  await Promise.all(["src", "public", "supabase"].map((name) =>
    cp(path.join(root, name), path.join(work, name), { recursive: true })));
  await symlink(path.join(root, "node_modules"), path.join(work, "node_modules"), "junction");
  const manifestPath = path.join(work, "src/manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.company.email = "test@example.test";
  await writeFile(manifestPath, JSON.stringify(manifest));

  const component = path.join(work, "src/lite/pages/proef.ts");
  await writeFile(component, `
import { PublicElement, customElement, html } from "../shared";
export const page = { path: "/voorbeeld/proef", title: "Test & pagina", description: "Een testpagina" };
@customElement("dimac-page-proef")
class TestPage extends PublicElement { render() { return html\`<p>Voorbeeld</p>\`; } }
`);
  const projects = path.join(work, "src/data/developments.ts");
  const original = await readFile(projects, "utf8");
  const updated = original.replace(
    "export const developments: Development[] = [",
    'export const developments: Development[] = [{ slug: "nieuw", name: "Nieuw", location: "Test" },',
  );
  assert.notEqual(updated, original);
  await writeFile(projects, updated);

  const build = (allowIndexing) => execute(process.execPath, [
    path.join(root, "node_modules/rollup/dist/bin/rollup"),
    "-c", path.join(root, "rollup.config.js"),
  ], { cwd: work, env: { ...process.env, VITE_ALLOW_INDEXING: allowIndexing, VITE_SITE_URL: "https://example.test" } });
  const read = (file) => readFile(path.join(work, "dist", file), "utf8");

  await build("false");
  const html = await read("voorbeeld/proef/index.html");
  const entries = JSON.parse(await read("lite/page-manifest.json"));
  assert.match(html, /<title>Test &amp; pagina<\/title>/);
  assert.ok(html.includes(entries.proef.file));
  assert.match(html, /noindex, nofollow/);
  assert.match(await read("projecten/nieuw/index.html"), /data-project-slug="nieuw"/);
  assert.match(await read("modelformulier-herroeping.txt"), /test@example\.test/);
  const bundles = (await readdir(path.join(work, "dist/lite"))).filter((file) => file.endsWith(".js"));
  const bundleContents = await Promise.all(bundles.map((file) => read(`lite/${file}`)));
  assert.ok(bundleContents.some((content) => content.includes("test@example.test")));
  assert.match(await read("robots.txt"), /Disallow: \//);
  assert.match(await read("robots.txt"), /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
  const sitemap = await read("sitemap.xml");
  assert.ok(sitemap.includes("https://example.test/voorbeeld/proef"));
  assert.ok(sitemap.includes("https://example.test/projecten/nieuw"));
  assert.ok(!sitemap.includes("/admin/quickscan"));

  await unlink(component);
  await writeFile(projects, original);
  await build("true");
  await assert.rejects(read("voorbeeld/proef/index.html"), { code: "ENOENT" });
  await assert.rejects(read("projecten/nieuw/index.html"), { code: "ENOENT" });
  assert.ok(!(await read("sitemap.xml")).includes("/voorbeeld/proef"));
  assert.match(await read("index.html"), /content="index, follow"/);
  assert.match(await read("admin/quickscan/index.html"), /content="noindex, nofollow"/);
  assert.match(await read("robots.txt"), /Allow: \//);

  await writeFile(component, `
export const page = { path: "/contact", title: "Dubbel", description: "Dubbel" };
@customElement("dimac-page-proef") class TestPage {}
`);
  assert.throws(() => discoverPages(path.join(work, "src/lite/pages")), /Duplicate page path/);
});
