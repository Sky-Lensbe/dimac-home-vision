import { BRAND, brandAssetUrl } from "../supabase/functions/_shared/brand/assets.js";
import { access, cp, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { V11_FONT_CSS } from "../src/frontend/v11/fonts.js";
import { pathToFileURL } from "node:url";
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
  const { siteUrl, allowIndexing, routes } = config;
  const { imageOf } = await import(pathToFileURL(path.resolve("src/frontend/v14/share.js")));
  const sheets = ["v14-base", "v14-site", "v14-ui", "v14-flow"];
  const withSlash = url => url.replace(/\/+$/, "") + "/";
  const jsonLd = obj => JSON.stringify(obj).replaceAll("<", "\\u003c");
  await mkdir("dist/frontend", { recursive: true });
  for (const name of ["pages", "forms", "quickscan", "admin", ...sheets]) {
    await cp(`src/frontend/${name}.css`, `dist/frontend/${name}.css`);
  }
  await cp("src/assets", "dist/assets", { recursive: true });
  await cp("src/media/v14", "dist/media/v14", { recursive: true });
  await cp("src/media/v11/fonts", "dist/media/v14/fonts", { recursive: true });
  await cp("public", "dist", { recursive: true, force: true });
  await writeFile("dist/manifest.json", JSON.stringify({
    id: "/", name: "Dimac", short_name: "Dimac", lang: "nl-BE",
    start_url: "/", scope: "/", display: "standalone",
    theme_color: "#122633", background_color: "#fcf9f4",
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

  // Een pakketaanvraag is een eigen scherm met de navigatie en ingang van Woningscan.
  const scan = pages.find(page => page.name === "woningscan");
  if (scan) pages.push({ ...scan, url: "/woningscan/aanvraag", output: "woningscan/aanvraag/index.html" });
  const outputs = new Set();
  for (const page of pages) {
    if (outputs.has(page.output)) throw new Error(`Duplicate page output: ${page.output}`);
    outputs.add(page.output);
    if (page.publicSite && page.kind !== "not-found") {
      const route = routes.get(page.url);
      if (!route) throw new Error(`Missing V14.1 route: ${page.url}`);
      Object.assign(page, route);
    }
  }

  for (const url of routes.keys()) {
    if (!pages.some(page => page.url === url && page.publicSite)) throw new Error(`Missing V14.1 output: ${url}`);
  }

  for (const page of pages) {
    const { output } = page;
    const pageTitle = page.project && page.project.location && !page.project.name.toLowerCase().endsWith(" " + page.project.location.toLowerCase())
      ? `${page.project.name}, ${page.project.location} | Dimac` : page.title;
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
    const canonical = escapeHtml(siteUrl + withSlash(page.canonical ?? page.url));
    const sharePath = page.publicSite ? imageOf(page.key) : siteManifest.image;
    if (!/^\/(assets|media)\/[a-z0-9/-]+\.webp$/.test(sharePath) && sharePath !== siteManifest.image) throw new Error(`Invalid image: ${sharePath}`);
    await access("dist" + sharePath);
    const image = escapeHtml(siteUrl + sharePath);
    const scanPage = page.url.startsWith("/woningscan");
    const theme = page.url === "/" || scanPage ? "#122633" : "#fcf9f4";
    const needsForms = page.needsForms;
    const css = page.style;
    const head = [
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      `<meta name="theme-color" content="${theme}" />`,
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
      ...(page.publicSite ? [
        '<link rel="preload" href="/media/v14/fonts/Manrope-Variable.woff2" as="font" type="font/woff2" crossorigin />',
        `<style>${V11_FONT_CSS.replaceAll("/media/v11/", "/media/v14/")}</style>`,
        ...sheets.map(name => `<link rel="stylesheet" href="/frontend/${name}.css" />`),
      ] : ['<link rel="preload" href="/assets/fonts/DimacDisplay-Medium-latin.woff2" as="font" type="font/woff2" crossorigin />']),
      ...(page.name === "home"
        ? [
            '<link rel="preload" href="/media/v14/keuze-renoveren.webp" as="image" type="image/webp" fetchpriority="high" />',
            '<link rel="preload" href="/media/v14/keuze-woningscan.webp" as="image" type="image/webp" fetchpriority="high" />',
          ]
        : []),
      ...entry.imports.map(
        (href) => `<link rel="modulepreload" href="${escapeHtml(href)}" />`,
      ),
      ...(page.publicSite ? [] : needsForms ? ["forms", css] : [css]).map(
        (name) =>
          `<link rel="preload" href="/frontend/${name}.css" as="fetch" crossorigin="anonymous" />`,
      ),
      `<link rel="icon" href="${BRAND.favicon}" type="image/png" />`,
      `<link rel="apple-touch-icon" href="${brandAssetUrl(BRAND.icon192)}" />`,
      `<link rel="manifest" href="${BRAND.manifest}" />`,
      ...(page.kind === "not-found" ? [] : [`<link rel="canonical" href="${canonical}" />`]),
      ...(page.publicSite && page.kind !== "not-found" ? [`<script type="application/ld+json">${jsonLd({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Organization", "@id": siteUrl + "/#organisatie", name: siteManifest.company.name,
            legalName: siteManifest.company.legalName, url: siteUrl + "/", logo: brandAssetUrl(BRAND.web),
            telephone: siteManifest.company.phone, email: siteManifest.company.email, areaServed: siteManifest.areasServed,
            address: { "@type": "PostalAddress", streetAddress: siteManifest.company.street, postalCode: siteManifest.company.postalCode,
              addressLocality: siteManifest.company.city, addressCountry: siteManifest.company.countryCode } },
          { "@type": "WebSite", "@id": siteUrl + "/#website", name: "DIMAC", url: siteUrl + "/", inLanguage: "nl-BE", publisher: { "@id": siteUrl + "/#organisatie" } },
          { "@type": "WebPage", name: pageTitle, description: pageDescription, url: siteUrl + withSlash(page.canonical ?? page.url), image: siteUrl + sharePath,
            inLanguage: "nl-BE", isPartOf: { "@id": siteUrl + "/#website" } },
          ...(page.url.startsWith("/renovaties/") ? [{ "@type": "Service", name: pageTitle.split(" | ")[0], description: pageDescription, areaServed: siteManifest.areasServed,
            provider: { "@id": siteUrl + "/#organisatie" } }] : []),
        ],
      })}</script>`] : []),
      ...(page.url === "/woningscan" ? [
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
      `<meta property="og:image" content="${image}" />`,
      `<meta property="og:image:type" content="${sharePath.endsWith(".webp") ? "image/webp" : "image/jpeg"}" />`,
      `<meta property="og:image:alt" content="${title}" />`,
      `<meta name="twitter:title" content="${title}" />`,
      `<meta name="twitter:description" content="${description}" />`,
      `<meta name="twitter:image" content="${image}" />`,
      '<meta property="og:locale" content="nl_BE" />',
      '<meta property="og:site_name" content="Dimac" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      ...(page.publicSite ? [] : [`<style id="dimac-shared-styles">${sharedCss}</style>`]),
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
    ${page.publicSite ? `<noscript><main style="background:#fcf9f4;color:#122633;padding:5vw;min-height:100vh"><h1>${title}</h1><p>${description}</p>
      <p>Schakel JavaScript in om de interactieve woning en formulieren te gebruiken.</p>
      <p>Neem contact op via <a href="mailto:${escapeHtml(siteManifest.company.email)}">${escapeHtml(siteManifest.company.email)}</a>.</p>
      <ul>${pages.filter(item => item.publicSite && !item.noindex && !item.canonical && item.kind !== "not-found").map(item => `<li><a href="${withSlash(item.url)}">${escapeHtml(item.title)}</a></li>`).join("")}</ul></main></noscript>` : ""}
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
  const sitemap = pages.filter(page => !page.noindex && !page.canonical && page.kind !== "not-found").map(page => withSlash(page.url));
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemap.map((url) => `  <url><loc>${escapeHtml(`${siteUrl}${url}`)}</loc></url>`),
    "</urlset>",
  ].join("\n");
  await writeFile("dist/sitemap.xml", xml);
}
