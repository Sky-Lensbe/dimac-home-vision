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
    'SUPABASE_SERVICE_ROLE_KEY="server_only_test_secret"',
  ].join("\n"));
  const manifestPath = path.join(work, "src/manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.company.email = "test@example.test";
  await writeFile(manifestPath, JSON.stringify(manifest));

  const component = path.join(work, "src/frontend/pages/proef.ts");
  await writeFile(component, `
import { PublicElement, customElement, html } from "../shared";
export const page = { path: "/voorbeeld/proef", title: "Test & pagina", description: "Een testpagina" };
@customElement("dimac-page-proef")
class TestPage extends PublicElement { render() { return html\`<p>Voorbeeld</p>\`; } }
`);
  const projects = path.join(work, "src/projects.json");
  const original = await readFile(projects, "utf8");
  const updated = [{ slug: "nieuw", name: "Nieuw testproject", location: "Test", summary: 'Een "woning" & <project>' }, ...JSON.parse(original)];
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
  const entries = JSON.parse(await read("frontend/page-manifest.json"));
  assert.ok(!html.includes("__DIMAC_CONFIG__"));
  assert.ok(!html.includes("server_only_test_secret"));
  for (const entry of Object.values(entries)) {
    assert.ok(entry.file.startsWith("/frontend/"));
    assert.ok(entry.imports.every((file) => file.startsWith("/frontend/")));
    await read(entry.file.slice(1));
  }
  assert.match(html, /<title>Test &amp; pagina<\/title>/);
  assert.ok(html.includes(entries.proef.file));
  assert.ok(html.includes('href="/frontend/pages.css"'));
  assert.ok(!html.includes("/lite/"));
  assert.match(html, /noindex, nofollow/);
  assert.ok(!html.includes("sb_publishable_test_key"));
  // V14.1: elk openbaar adres heeft een eigen HTML-bestand met eigen titel, beschrijving, canoniek adres en deelbeeld.
  const project = await read("projecten/nieuw/index.html");
  assert.match(project, /<title>Nieuw testproject \| DIMAC<\/title>/);
  assert.match(project, /content="Een &quot;woning&quot; &amp; &lt;project&gt;"/);
  assert.match(project, /<link rel="canonical" href="https:\/\/example\.test\/projecten\/nieuw" \/>/);
  const { createPaths } = await import("../src/frontend/v14/paths.js");
  const { sitePages } = createPaths(JSON.parse(await readFile(path.join(work, "src/data/renovaties.json"), "utf8")), updated);
  for (const page of sitePages()) {
    const generated = await read(page.url === "/" ? "index.html" : `${page.url.slice(1)}/index.html`);
    assert.ok(generated.includes(entries.site.file), page.url);
    assert.ok(generated.includes('<main id="detail"') && generated.includes('<main id="keuze"'), page.url);
    assert.ok(generated.includes(`<title>${page.title.replaceAll("&", "&amp;")}</title>`), page.url);
    assert.ok(generated.includes(`<link rel="canonical" href="https://example.test${page.canonical ?? page.url}" />`), page.url);
    assert.ok(generated.includes(`<meta property="og:image" content="https://example.test${page.image}" />`), page.url);
    assert.doesNotMatch(generated, /data:image|data:font|base64,|demo12|desk12|Demonstratie|proefversie/i, `${page.url}: geen ingesloten bundel of demonstratiedelen`);
    assert.match(generated, /noindex, nofollow/, page.url);
  }
  assert.match(await read("index.html"), /fetchpriority="high"/);
  assert.match(await read("renovaties/index.html"), /<main id="keuze" hidden>[\s\S]*loading="lazy"/, "buiten het keuzescherm laden de keuzefoto's uitgesteld");
  for (const page of discoverPages(path.join(work, "src/frontend/pages"))) {
    const generated = await read(`${page.url.slice(1)}/index.html`);
    assert.ok(generated.includes("<dimac-app></dimac-app>"));
    assert.ok(generated.includes(entries[page.name].file));
  }
  const notFound = await read("404.html");
  assert.match(notFound, /<title>Pagina niet gevonden \| DIMAC<\/title>/);
  assert.match(notFound, /content="noindex, nofollow"/);
  assert.ok(notFound.includes('location.replace("/renovaties" + location.search + location.hash)'));
  assert.ok(notFound.includes('location.replace("/projecten" + location.search + location.hash)'));
  assert.match(await read("modelformulier-herroeping.txt"), /test@example\.test/);
  const bundles = (await readdir(path.join(work, "dist/frontend"))).filter((file) => file.endsWith(".js"));
  const bundleContents = await Promise.all(bundles.map((file) => read(`frontend/${file}`)));
  assert.ok(bundleContents.some((content) => content.includes("https://supabase.example.test")));
  assert.ok(bundleContents.some((content) => content.includes("sb_publishable_test_key")));
  assert.ok(bundleContents.every((content) => !content.includes("server_only_test_secret")));
  assert.ok(bundleContents.some((content) => content.includes("test@example.test")));
  assert.ok(bundleContents.some((content) => content.includes("Nieuw testproject")));
  assert.match(await read("robots.txt"), /Disallow: \//);
  assert.match(await read("robots.txt"), /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
  const organization = (await read("index.html")).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(organization);
  assert.equal(JSON.parse(organization[1])["@type"], "Organization");
  assert.equal(JSON.parse(organization[1]).email, "test@example.test");
  const sitemap = await read("sitemap.xml");
  assert.ok(sitemap.includes("https://example.test/voorbeeld/proef"));
  assert.ok(sitemap.includes("https://example.test/projecten/nieuw"));
  assert.ok(!sitemap.includes("/admin/quickscan"));
  // Een tweede adres voor dezelfde inhoud en de aanvraagpagina staan niet in de sitemap.
  for (const hidden of ["/totaalrenovaties<", "/projecten<", "/woningscan/aanvraag", "/404"]) assert.ok(!sitemap.includes(`https://example.test${hidden}`), hidden);
  assert.ok(sitemap.includes("https://example.test/renovaties/laadpalen") && sitemap.includes("https://example.test/woningscan/quickscan"));

  await writeFile(path.join(work, "dist/achtergebleven.txt"), "oud");
  await writeFile(path.join(work, "dist/assets/achtergebleven.jpg"), "oud");
  await writeFile(path.join(work, "dist/frontend/achtergebleven.js"), "oud");
  await writeFile(path.join(work, "buiten-dist.txt"), "behouden");
  await unlink(component);
  await writeFile(projects, original);
  await build("true", { SUPABASE_URL: "https://override.example.test", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_override" });
  for (const file of ["achtergebleven.txt", "assets/achtergebleven.jpg", "frontend/achtergebleven.js"]) {
    await assert.rejects(read(file), { code: "ENOENT" });
  }
  assert.equal(await readFile(path.join(work, "buiten-dist.txt"), "utf8"), "behouden");
  await assert.rejects(read("voorbeeld/proef/index.html"), { code: "ENOENT" });
  await assert.rejects(read("projecten/nieuw/index.html"), { code: "ENOENT" });
  assert.ok(!(await read("sitemap.xml")).includes("/voorbeeld/proef"));
  assert.match(await read("index.html"), /content="index, follow"/);
  const overrideEntries = JSON.parse(await read("frontend/page-manifest.json"));
  const overrideBundles = [...new Set(Object.values(overrideEntries).flatMap((entry) => [entry.file, ...entry.imports]))];
  const overrideContents = await Promise.all(overrideBundles.map((file) => read(file.slice(1))));
  assert.ok(overrideContents.some((content) => content.includes("https://override.example.test")));
  assert.ok(overrideContents.some((content) => content.includes("sb_publishable_override")));
  assert.ok(!(await read("index.html")).includes("__DIMAC_CONFIG__"));
  assert.match(await read("admin/quickscan/index.html"), /content="noindex, nofollow"/);
  assert.match(await read("robots.txt"), /Allow: \//);
  await build("false", {
    DIMAC_SITE_URL: "https://staging.dimac.be",
  });
  assert.match(await read("index.html"), /content="noindex, nofollow"/);
  assert.match(await read("index.html"), /href="https:\/\/staging\.dimac\.be\/"/);
  assert.match(await read("robots.txt"), /Disallow: \//);
  assert.match(await read("robots.txt"), /Sitemap: https:\/\/staging\.dimac\.be\/sitemap\.xml/);
  const stagingBundles = (await readdir(path.join(work, "dist/frontend"))).filter((file) => file.endsWith(".js"));
  const stagingContents = await Promise.all(stagingBundles.map((file) => read(`frontend/${file}`)));
  assert.ok(stagingContents.some((content) => content.includes("https://supabase.example.test")));
  assert.ok(stagingContents.some((content) => content.includes("sb_publishable_test_key")));
  assert.ok(stagingContents.every((content) => !content.includes("server_only_test_secret")));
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
  });

  await writeFile(component, `
export const page = { path: "/admin/quickscan", title: "Dubbel", description: "Dubbel" };
@customElement("dimac-page-proef") class TestPage {}
`);
  assert.throws(() => discoverPages(path.join(work, "src/frontend/pages")), /Duplicate page path/);
  await writeFile(component, `
export const page = { path: "/proef", description: "Ontbrekende titel" };
@customElement("dimac-page-proef") class TestPage {}
`);
  await assert.rejects(build("false"), /Invalid or missing title/);
});
