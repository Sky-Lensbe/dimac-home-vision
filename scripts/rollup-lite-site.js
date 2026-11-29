import { cp, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvFile } from "node:process";

export default function liteSite(discoveredPages) {
  return { name: "lite-site", writeBundle: () => buildSite(discoveredPages) };
}

async function buildSite(discoveredPages) {
  loadEnvFile(".env");
  const siteManifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
  const allowIndexing = process.env.DIMAC_ALLOW_INDEXING === "true";
  const siteUrl = (process.env.DIMAC_SITE_URL || siteManifest.siteUrl).replace(/\/+$/, "");
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  let parsedSupabaseUrl;
  try {
    parsedSupabaseUrl = new URL(supabaseUrl);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    throw new Error("SUPABASE_URL must be an HTTP(S) URL");
  }
  if (!/^https?:$/.test(parsedSupabaseUrl.protocol) || parsedSupabaseUrl.username || parsedSupabaseUrl.password) {
    throw new Error("SUPABASE_URL must be an HTTP(S) URL without credentials");
  }
  if (!supabasePublishableKey?.startsWith("sb_publishable_")) throw new Error("SUPABASE_PUBLISHABLE_KEY must be a public publishable key");
  await mkdir("dist/lite", { recursive: true });
  for (const name of ["pages", "forms", "quickscan", "admin"]) {
    await cp(`src/lite/${name}.css`, `dist/lite/${name}.css`);
  }
  await cp("src/assets", "dist/assets", { recursive: true });
  await cp("public", "dist", { recursive: true, force: true });
  const withdrawalTemplate = await readFile("public/modelformulier-herroeping.txt", "utf8");
  const companyFields = {
    "__COMPANY_LEGAL_NAME__": siteManifest.company.legalName,
    "__COMPANY_STREET__": siteManifest.company.street,
    "__COMPANY_POSTAL_CODE__": siteManifest.company.postalCode,
    "__COMPANY_CITY__": siteManifest.company.city,
    "__COMPANY_COUNTRY__": siteManifest.company.country,
    "__COMPANY_EMAIL__": siteManifest.company.email,
  };
  let withdrawalForm = withdrawalTemplate;
  for (const [placeholder, value] of Object.entries(companyFields)) {
    if (typeof value !== "string" || !value || !withdrawalForm.includes(placeholder)) throw new Error(`Invalid withdrawal form field: ${placeholder}`);
    withdrawalForm = withdrawalForm.replaceAll(placeholder, () => value);
  }
  await writeFile("dist/modelformulier-herroeping.txt", withdrawalForm);
  const robots = await readFile("public/robots.txt", "utf8");
  if (!robots.includes("Disallow: /") || !/^Sitemap: .+$/m.test(robots)) throw new Error("Invalid robots.txt template");
  await writeFile("dist/robots.txt", robots
    .replace("Disallow: /", allowIndexing ? "Allow: /" : "Disallow: /")
    .replace(/^Sitemap: .+$/m, () => `Sitemap: ${siteUrl}/sitemap.xml`));

  const sharedCss = await readFile("src/lite/shared.css", "utf8");
  const manifest = JSON.parse(
    await readFile("dist/lite/page-manifest.json", "utf8"),
  );
  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const config = JSON.stringify({ siteUrl, allowIndexing, supabaseUrl, supabasePublishableKey }).replaceAll(
    "<",
    "\\u003c",
  );

  const pages = discoveredPages.filter((page) => page.kind !== "project-detail").map((page) => ({
    ...page,
    source: page.name === "home" ? "src/index.html" : `src/pages-html/${page.name}.html`,
    output: page.kind === "not-found" ? "404.html" : page.url === "/" ? "index.html" : `${page.url.slice(1)}/index.html`,
  }));
  const projectPage = discoveredPages.find((page) => page.kind === "project-detail");

  const developments = JSON.parse(
    await readFile("src/projects.json", "utf8"),
  );
  if (!Array.isArray(developments))
    throw new Error("Invalid developments manifest.");
  const slugs = new Set();
  for (const project of developments) {
    if (
      typeof project?.slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) ||
      slugs.has(project.slug)
    ) {
      throw new Error(`Invalid or duplicate project slug: ${project.slug}`);
    }
    slugs.add(project.slug);
    pages.push({
      ...projectPage,
      source: `src/pages-html/${projectPage.name}.html`,
      output: `${projectPage.url.slice(1)}/${project.slug}/index.html`,
      url: `${projectPage.url}/${project.slug}`,
      project,
    });
  }

  const outputs = new Set();
  for (const page of pages) {
    if (outputs.has(page.output)) throw new Error(`Duplicate page output: ${page.output}`);
    outputs.add(page.output);
  }

  for (const page of pages) {
    const { source, output } = page;
    let html;
    try {
      html = await readFile(source, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      if (!page.title || !page.description || page.kind) throw new Error(`Missing template or page title and description: ${source}`, { cause: error });
      html = `<!doctype html>
<html lang="nl">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    __DIMAC_HEAD__
  </head>
  <body>
    <dimac-app></dimac-app>
    <script type="module" src="/lite/${page.name}.js"></script>
  </body>
</html>
`;
    }
    if (page.title) html = html.replace(/<title>[^<]+<\/title>/, () => `<title>${escapeHtml(page.title)}</title>`);
    if (page.description) html = html.replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${escapeHtml(page.description)}" />`);
    if (page.project) {
      html = html
        .replace("__PROJECT_SLUG__", escapeHtml(page.project.slug))
        .replace(
          "__PROJECT_TITLE__",
          escapeHtml(`${page.project.name}, ${page.project.location} | Dimac`),
        )
        .replace(
          "__PROJECT_DESCRIPTION__",
          escapeHtml(
            page.project.summary ??
              `Bekijk het project van DIMAC in ${page.project.location}.`,
          ),
        );
    }
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(
      /<meta name="description" content="([^"]*)" \/>/,
    )?.[1];
    const entry = manifest[page.name];
    if (
      !title ||
      description === undefined ||
      typeof entry?.file !== "string" ||
      !Array.isArray(entry.imports)
    )
      throw new Error(`Invalid page template: ${source}`);
    const entryPlaceholder = `src="/lite/${page.name}.js"`;
    if (!html.includes(entryPlaceholder))
      throw new Error(`Missing page entry in template: ${source}`);
    html = html.replace(entryPlaceholder, `src="${escapeHtml(entry.file)}"`);
    const canonical = escapeHtml(`${siteUrl}${page.url}`);
    const needsForms = page.needsForms;
    const css = page.style;
    const head = [
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '<meta name="theme-color" content="#f7f5f1" />',
      '<meta name="author" content="Dimac" />',
      `<meta name="robots" content="${allowIndexing && !page.noindex ? "index, follow" : "noindex, nofollow"}" />`,
      `<script>globalThis.__DIMAC_CONFIG__=${config};</script>`,
      `<script>
      globalThis.addEventListener("error", (event) => {
        if (!(event.target instanceof HTMLScriptElement) || event.target.type !== "module") return;
        console.error("Failed to load the page module.", event.target.src);
        const root = document.querySelector("dimac-app");
        if (!root) return;
        const message = document.createElement("p");
        message.setAttribute("role", "alert");
        message.textContent = "De pagina kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
        const retry = document.createElement("button");
        retry.textContent = "Opnieuw proberen";
        retry.addEventListener("click", () => location.reload());
        root.replaceChildren(message, retry);
      }, true);
    </script>`,
      '<link rel="preload" href="/assets/fonts/DimacDisplay-Medium-latin.woff2" as="font" type="font/woff2" crossorigin />',
      ...(page.name === "home"
        ? [
            '<link rel="preload" href="/assets/hero-living.jpg" as="image" type="image/jpeg" media="(min-width: 1024px)" fetchpriority="high" />',
            '<link rel="preload" href="/assets/hero-living-web.avif" as="image" type="image/avif" media="(max-width: 1023px)" fetchpriority="high" />',
          ]
        : []),
      ...entry.imports.map(
        (href) => `<link rel="modulepreload" href="${escapeHtml(href)}" />`,
      ),
      ...(needsForms ? ["forms", css] : [css]).map(
        (name) =>
          `<link rel="preload" href="/lite/${name}.css" as="fetch" crossorigin="anonymous" />`,
      ),
      '<link rel="icon" href="/assets/favicon-small.png" type="image/png" />',
      '<link rel="apple-touch-icon" href="/favicon.png" />',
      `<link rel="canonical" href="${canonical}" />`,
      ...(page.name === "woningscan" ? [
        `<script type="application/ld+json" data-page-breadcrumbs>${JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
            { "@type": "ListItem", position: 2, name: "Woningscan" },
          ],
        }).replaceAll("<", "\\u003c")}</script>`,
      ] : []),
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:description" content="${description}" />`,
      '<meta property="og:type" content="website" />',
      `<meta property="og:url" content="${canonical}" />`,
      `<meta property="og:image" content="${escapeHtml(siteUrl)}/og-dimac.jpg" />`,
      '<meta property="og:locale" content="nl_BE" />',
      '<meta property="og:site_name" content="Dimac" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      `<style id="dimac-shared-styles">${sharedCss}</style>`,
    ].join("\n    ");
    if (!html.includes("__DIMAC_HEAD__"))
      throw new Error(`Missing head placeholder: ${source}`);
    html = html.replace("__DIMAC_HEAD__", () => head);
    if (page.kind === "not-found") {
      html = html.replace(
        "__DIMAC_LEGACY_REDIRECT__",
        `<script>
      if (location.pathname.startsWith("/diensten/")) location.replace("/totaalrenovaties" + location.search + location.hash);
      else if (location.pathname.startsWith("/realisaties/")) location.replace("/projecten" + location.search + location.hash);
    </script>`,
      );
    }
    await mkdir(path.dirname(`dist/${output}`), { recursive: true });
    await writeFile(`dist/${output}`, html);
  }

  const projectManifest = "dist/lite/project-pages.json";
  let previousProjects = [];
  try {
    previousProjects = JSON.parse(await readFile(projectManifest, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!Array.isArray(previousProjects))
    throw new Error("Invalid project page manifest.");
  for (const slug of previousProjects) {
    if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
      throw new Error("Invalid slug in project page manifest.");
    if (!slugs.has(slug)) {
      try {
        const oldOutput = `${projectPage.url.slice(1)}/${slug}/index.html`;
        if (!outputs.has(oldOutput)) await unlink(`dist/${oldOutput}`);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }
  await writeFile(projectManifest, JSON.stringify([...slugs]));
  const pageManifest = "dist/lite/site-pages.json";
  let previousPages = [];
  try {
    previousPages = JSON.parse(await readFile(pageManifest, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!Array.isArray(previousPages)) throw new Error("Invalid site page manifest.");
  for (const output of previousPages) {
    if (typeof output !== "string" || !/^(?:index\.html|404\.html|(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)+index\.html)$/.test(output)) {
      throw new Error("Invalid output in site page manifest.");
    }
    if (!outputs.has(output)) {
      try {
        await unlink(`dist/${output}`);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }
  await writeFile(pageManifest, JSON.stringify([...outputs]));
  const sitemap = pages.filter((page) => !page.noindex && page.kind !== "not-found").map((page) => page.url);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemap.map((url) => `  <url><loc>${escapeHtml(`${siteUrl}${url}`)}</loc></url>`),
    "</urlset>",
  ].join("\n");
  await writeFile("dist/sitemap.xml", xml);
}
