import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, readdir, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { discoverPages } from "../scripts/discover-pages.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const execute = promisify(execFile);

test("een nieuw paginacomponent en project worden automatisch gebouwd en verwijderd", async (t) => {
  const work = await mkdtemp(path.join(tmpdir(), "dimac-pages-"));
  t.after(() => rm(work, { recursive: true, force: true }));
  await Promise.all(["src", "public", "supabase"].map((name) =>
    cp(path.join(root, name), path.join(work, name), { recursive: true })));
  await symlink(path.join(root, "node_modules"), path.join(work, "node_modules"), "junction");
  await writeFile(path.join(work, ".env"), [
    'SUPABASE_PROJECT_ID="test-project"',
    'SUPABASE_URL="https://supabase.example.test"',
    'SUPABASE_PUBLISHABLE_KEY="sb_publishable_test_key"',
  ].join("\n"));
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
  const projects = path.join(work, "src/projects.json");
  const original = await readFile(projects, "utf8");
  const updated = [{ slug: "nieuw", name: "Nieuw testproject", location: "Test", status: "Gerealiseerd", type: "Nieuwbouw" }, ...JSON.parse(original)];
  await writeFile(projects, JSON.stringify(updated));

  const build = (allowIndexing, overrides = {}) => {
    const env = { ...process.env, DIMAC_ALLOW_INDEXING: allowIndexing, DIMAC_SITE_URL: "https://example.test" };
    delete env.SUPABASE_URL;
    delete env.SUPABASE_PUBLISHABLE_KEY;
    return execute(process.execPath, [
      path.join(root, "node_modules/rollup/dist/bin/rollup"),
      "-c", path.join(root, "rollup.config.js"),
    ], { cwd: work, env: { ...env, ...overrides } });
  };
  const read = (file) => readFile(path.join(work, "dist", file), "utf8");

  await build("false");
  const html = await read("voorbeeld/proef/index.html");
  const entries = JSON.parse(await read("lite/page-manifest.json"));
  assert.match(html, /<title>Test &amp; pagina<\/title>/);
  assert.ok(html.includes(entries.proef.file));
  assert.match(html, /noindex, nofollow/);
  assert.ok(html.includes('"supabaseUrl":"https://supabase.example.test"'));
  assert.ok(html.includes('"supabasePublishableKey":"sb_publishable_test_key"'));
  assert.match(await read("projecten/nieuw/index.html"), /data-project-slug="nieuw"/);
  assert.match(await read("modelformulier-herroeping.txt"), /test@example\.test/);
  const bundles = (await readdir(path.join(work, "dist/lite"))).filter((file) => file.endsWith(".js"));
  const bundleContents = await Promise.all(bundles.map((file) => read(`lite/${file}`)));
  assert.ok(bundleContents.some((content) => content.includes("test@example.test")));
  assert.ok(bundleContents.some((content) => content.includes("Nieuw testproject") && content.includes("Gerealiseerd") && content.includes("Nieuwbouw")));
  assert.match(await read("robots.txt"), /Disallow: \//);
  assert.match(await read("robots.txt"), /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
  const woningscan = await read("woningscan/index.html");
  const breadcrumb = woningscan.match(/<script type="application\/ld\+json" data-page-breadcrumbs>([\s\S]*?)<\/script>/);
  assert.ok(breadcrumb);
  assert.deepEqual(JSON.parse(breadcrumb[1]), {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://example.test/" },
      { "@type": "ListItem", position: 2, name: "Woningscan" },
    ],
  });
  assert.ok(!(await read("index.html")).includes("data-page-breadcrumbs"));
  const sitemap = await read("sitemap.xml");
  assert.ok(sitemap.includes("https://example.test/voorbeeld/proef"));
  assert.ok(sitemap.includes("https://example.test/projecten/nieuw"));
  assert.ok(!sitemap.includes("/admin/quickscan"));

  await unlink(component);
  await writeFile(projects, original);
  await build("true", { SUPABASE_URL: "https://override.example.test", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_override" });
  await assert.rejects(read("voorbeeld/proef/index.html"), { code: "ENOENT" });
  await assert.rejects(read("projecten/nieuw/index.html"), { code: "ENOENT" });
  assert.ok(!(await read("sitemap.xml")).includes("/voorbeeld/proef"));
  assert.match(await read("index.html"), /content="index, follow"/);
  assert.ok((await read("index.html")).includes('"supabaseUrl":"https://override.example.test"'));
  assert.ok((await read("index.html")).includes('"supabasePublishableKey":"sb_publishable_override"'));
  assert.match(await read("admin/quickscan/index.html"), /content="noindex, nofollow"/);
  assert.match(await read("robots.txt"), /Allow: \//);
  await assert.rejects(build("false", { SUPABASE_PUBLISHABLE_KEY: "private-key" }), /SUPABASE_PUBLISHABLE_KEY/);

  await t.test("dubbele en ongeldige projectslugs stoppen de build", async () => {
    for (const entries of [
      [{ slug: "dubbel", name: "Een", location: "Test" }, { slug: "dubbel", name: "Twee", location: "Test" }],
      [{ slug: "../ongeldig", name: "Ongeldig", location: "Test" }],
    ]) {
      await writeFile(projects, JSON.stringify(entries));
      await assert.rejects(build("false"), /Invalid or duplicate project slug/);
    }
  });
  await t.test("een leeg projectenmanifest verwijdert oude projectpagina's", async () => {
    await writeFile(projects, "[]");
    await build("false");
    await assert.rejects(read("projecten/diest/index.html"), { code: "ENOENT" });
    assert.ok(!(await read("sitemap.xml")).includes("/projecten/diest"));
    assert.match(await read("projecten/index.html"), /<meta name="robots" content="noindex, nofollow"/);
  });

  await writeFile(component, `
export const page = { path: "/contact", title: "Dubbel", description: "Dubbel" };
@customElement("dimac-page-proef") class TestPage {}
`);
  assert.throws(() => discoverPages(path.join(work, "src/lite/pages")), /Duplicate page path/);
});
