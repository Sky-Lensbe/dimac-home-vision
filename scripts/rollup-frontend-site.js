import { BRAND, brandAssetUrl } from "../supabase/functions/_shared/brand/assets.js";
import { cp, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { V11_BACKGROUNDS, V11_BOOT_STYLE_ID, V11_FONT_CSS, V11_FONT_STYLE_ID } from "../src/frontend/v11/fonts.js";
import path from "node:path";

/** Elke categorie en elke dienst van de V11-renovatiepagina's krijgt een eigen adres, titel en beschrijving. */
export function renovationRoutes(catalog) {
  if (!Array.isArray(catalog?.categories)) throw new Error("Invalid renovation catalog.");
  const routes = [];
  const slugs = new Set();
  const add = (slug, title, description) => {
    if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug)) throw new Error(`Invalid or duplicate renovation slug: ${slug}`);
    if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim()) throw new Error(`Invalid renovation page: ${slug}`);
    slugs.add(slug);
    routes.push({ slug, title: `${title} | DIMAC`, description });
  };
  for (const category of catalog.categories) {
    add(category.slug, category.name, category.intro);
    if (!Array.isArray(category.services)) throw new Error(`Invalid renovation category: ${category.slug}`);
    for (const service of category.services) add(service.slug, service.title, service.text);
  }
  return routes;
}

export default function frontendSite(discoveredPages, buildConfig) {
  return { name: "frontend-site", writeBundle: () => buildSite(discoveredPages, buildConfig) };
}

async function buildSite(discoveredPages, config) {
  const siteManifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
  const { siteUrl, allowIndexing } = config;
  await mkdir("dist/frontend", { recursive: true });
  for (const name of ["pages", "forms", "quickscan", "admin", "v11-base", "v11-pages", "v11-motion"]) {
    await cp(`src/frontend/${name}.css`, `dist/frontend/${name}.css`);
  }
  await cp("src/assets", "dist/assets", { recursive: true });
  // Beelden en lettertypen van het V11-ontwerp: eigen map met een eigen budget (scripts/resource-budgets.js).
  await cp("src/media", "dist/media", { recursive: true });
  await cp("public", "dist", { recursive: true, force: true });
  await writeFile("dist/manifest.json", JSON.stringify({
    id: "/", name: "Dimac", short_name: "Dimac", lang: "nl-BE",
    start_url: "/", scope: "/", display: "standalone",
    theme_color: "#ffffff", background_color: "#ffffff",
    icons: [
      { src: brandAssetUrl(BRAND.icon192), sizes: "192x192", type: BRAND.icon192.content_type, purpose: "any" },
      { src: brandAssetUrl(BRAND.icon512), sizes: "512x512", type: BRAND.icon512.content_type, purpose: "any" },
      { src: brandAssetUrl(BRAND.maskable), sizes: "512x512", type: BRAND.maskable.content_type, purpose: "maskable" },
    ],
  }, null, 2));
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

  const sharedCss = await readFile("src/frontend/shared.css", "utf8");
  const v11Media = JSON.parse(await readFile("src/data/v11-media.json", "utf8"));
  const homeMedia = JSON.parse(await readFile("src/data/v11-home-media.json", "utf8"));
  const manifest = JSON.parse(
    await readFile("dist/frontend/page-manifest.json", "utf8"),
  );
  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const pages = discoveredPages.filter((page) => page.kind !== "project-detail").map((page) => ({
    ...page,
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
      output: `${projectPage.url.slice(1)}/${project.slug}/index.html`,
      url: `${projectPage.url}/${project.slug}`,
      project,
    });
  }

  const renovationPage = discoveredPages.find((page) => page.name === "renovaties" && !page.kind);
  if (renovationPage) {
    const catalog = JSON.parse(await readFile("src/data/renovaties.json", "utf8"));
    for (const route of renovationRoutes(catalog)) {
      pages.push({
        ...renovationPage,
        output: `${renovationPage.url.slice(1)}/${route.slug}/index.html`,
        url: `${renovationPage.url}/${route.slug}`,
        title: route.title,
        description: route.description,
      });
    }
  }

  const outputs = new Set();
  for (const page of pages) {
    if (outputs.has(page.output)) throw new Error(`Duplicate page output: ${page.output}`);
    outputs.add(page.output);
  }

  for (const page of pages) {
    const { output } = page;
    const pageTitle = page.project ? `${page.project.name}, ${page.project.location} | Dimac` : page.title;
    const pageDescription = page.project
      ? page.project.summary ?? `Bekijk het project van DIMAC in ${page.project.location}.`
      : page.description;
    const entry = manifest[page.name];
    if (
      typeof pageTitle !== "string" || !pageTitle.trim() ||
      typeof pageDescription !== "string" ||
      typeof entry?.file !== "string" ||
      !Array.isArray(entry.imports)
    )
      throw new Error(`Invalid page metadata or entry: ${page.name}`);
    const title = escapeHtml(pageTitle);
    const description = escapeHtml(pageDescription);
    const canonical = escapeHtml(`${siteUrl}${page.url}`);
    const needsForms = page.needsForms;
    const css = page.style;
    const v11Sheets = { "v11-home": ["v11-base", "v11-pages"], v11: ["v11-base", "v11-pages", "v11-motion"] };
    const v11 = Object.hasOwn(v11Sheets, css);
    const head = [
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '<meta name="theme-color" content="#f7f5f1" />',
      '<meta name="author" content="Dimac" />',
      `<meta name="robots" content="${allowIndexing && !page.noindex ? "index, follow" : "noindex, nofollow"}" />`,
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
      ...(v11 ? [] : ['<link rel="preload" href="/assets/fonts/DimacDisplay-Medium-latin.woff2" as="font" type="font/woff2" crossorigin />']),
      ...(v11 ? [
        `<link rel="preload" href="/media/v11/fonts/Manrope-Variable.woff2" as="font" type="font/woff2" crossorigin />`,
        `<style id="${V11_FONT_STYLE_ID}">${V11_FONT_CSS}</style>`,
        // Geen witte flits vóór het ontwerp verschijnt; de pagina neemt de achtergrond over en verwijdert deze regel.
        `<style id="${V11_BOOT_STYLE_ID}">html,body{background:${V11_BACKGROUNDS[page.name] ?? V11_BACKGROUNDS.renovaties}}</style>`,
      ] : []),
      ...(page.name === "home"
        ? [["reno", homeMedia.renoSmall], ["scan", homeMedia.scanSmall]].map(([key, small]) =>
            `<link rel="preload" href="${escapeHtml(v11Media[key])}" imagesrcset="${escapeHtml(`${small} ${homeMedia.smallWidth}w, ${v11Media[key]} ${homeMedia.fullWidth}w`)}" imagesizes="${escapeHtml(homeMedia.sizes)}" as="image" type="image/webp" fetchpriority="high" />`)
        : []),
      ...entry.imports.map(
        (href) => `<link rel="modulepreload" href="${escapeHtml(href)}" />`,
      ),
      ...(v11 ? [...v11Sheets[css], ...(needsForms ? ["forms", "pages"] : [])] : needsForms ? ["forms", css] : [css]).map(
        (name) =>
          `<link rel="preload" href="/frontend/${name}.css" as="fetch" crossorigin="anonymous" />`,
      ),
      `<link rel="icon" href="${BRAND.favicon}" type="image/png" />`,
      `<link rel="apple-touch-icon" href="${brandAssetUrl(BRAND.icon192)}" />`,
      `<link rel="manifest" href="${BRAND.manifest}" />`,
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
    const legacyRedirect = page.kind === "not-found" ? `<script>
      if (location.pathname.startsWith("/diensten/")) location.replace("/totaalrenovaties" + location.search + location.hash);
      else if (location.pathname.startsWith("/realisaties/")) location.replace("/projecten" + location.search + location.hash);
    </script>` : "";
    const html = `<!doctype html>
<html lang="nl"${page.project ? ` data-project-slug="${escapeHtml(page.project.slug)}"` : ""}>
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    ${head}
  </head>
  <body>
    ${legacyRedirect}
    <dimac-app></dimac-app>
    <script type="module" src="${escapeHtml(entry.file)}"></script>
  </body>
</html>
`;
    await mkdir(path.dirname(`dist/${output}`), { recursive: true });
    await writeFile(`dist/${output}`, html);
  }

  const projectManifest = "dist/frontend/project-pages.json";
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
  const pageManifest = "dist/frontend/site-pages.json";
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
