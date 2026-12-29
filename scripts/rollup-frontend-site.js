import { BRAND, brandAssetUrl } from "../supabase/functions/_shared/brand/assets.js";
import { cp, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { NOT_FOUND, createPaths } from "../src/frontend/v14/paths.js";
import { BOOT_CSS, FONT_CSS, OPENING_SCRIPT, STYLE_SHEETS, shellBody } from "../src/frontend/v14/shell.js";
import path from "node:path";

export default function frontendSite(discoveredPages, buildConfig) {
  return { name: "frontend-site", writeBundle: () => buildSite(discoveredPages, buildConfig) };
}

async function buildSite(discoveredPages, config) {
  const siteManifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
  const { siteUrl, allowIndexing } = config;
  await mkdir("dist/frontend", { recursive: true });
  for (const name of ["pages", "forms", "quickscan", "admin", ...STYLE_SHEETS]) {
    await cp(`src/frontend/${name}.css`, `dist/frontend/${name}.css`);
  }
  await cp("src/assets", "dist/assets", { recursive: true });
  // Beelden en lettertypen van het V14.1-ontwerp: eigen map met een eigen budget (scripts/resource-budgets.js).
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
  const manifest = JSON.parse(
    await readFile("dist/frontend/page-manifest.json", "utf8"),
  );
  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const pages = discoveredPages.map((page) => ({
    ...page,
    output: `${page.url.slice(1)}/index.html`,
  }));
  const developments = JSON.parse(await readFile("src/projects.json", "utf8"));
  if (!Array.isArray(developments)) throw new Error("Invalid developments manifest.");
  const slugs = new Set();
  for (const project of developments) {
    if (typeof project?.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) {
      throw new Error(`Invalid or duplicate project slug: ${project.slug}`);
    }
    slugs.add(project.slug);
  }

  const outputs = new Set();
  for (const page of pages) {
    if (outputs.has(page.output)) throw new Error(`Duplicate page output: ${page.output}`);
    outputs.add(page.output);
  }

  for (const page of pages) {
    const { output } = page;
    const pageTitle = page.title;
    const pageDescription = page.description;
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
      '<link rel="preload" href="/assets/fonts/DimacDisplay-Medium-latin.woff2" as="font" type="font/woff2" crossorigin />',
      ...entry.imports.map(
        (href) => `<link rel="modulepreload" href="${escapeHtml(href)}" />`,
      ),
      ...(needsForms ? ["forms", css] : [css]).map(
        (name) =>
          `<link rel="preload" href="/frontend/${name}.css" as="fetch" crossorigin="anonymous" />`,
      ),
      `<link rel="icon" href="${BRAND.favicon}" type="image/png" />`,
      `<link rel="apple-touch-icon" href="${brandAssetUrl(BRAND.icon192)}" />`,
      `<link rel="manifest" href="${BRAND.manifest}" />`,
      `<link rel="canonical" href="${canonical}" />`,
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
    const legacyRedirect = "";
    const html = `<!doctype html>
<html lang="nl">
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

  // ---- V14.1: één HTML-bestand per openbaar adres, met eigen titel, beschrijving, canoniek adres en deelbeeld.
  const siteEntry = manifest.site;
  if (typeof siteEntry?.file !== "string" || !Array.isArray(siteEntry.imports)) throw new Error("Missing site entry.");
  const organization = {
    "@context": "https://schema.org", "@type": "Organization", "@id": `${siteUrl}/#organisatie`,
    name: siteManifest.company.name, legalName: siteManifest.company.legalName, url: `${siteUrl}/`,
    telephone: siteManifest.company.phone, email: siteManifest.company.email, vatID: siteManifest.company.vatNumber,
    address: { "@type": "PostalAddress", streetAddress: siteManifest.company.street, postalCode: siteManifest.company.postalCode, addressLocality: siteManifest.company.city, addressCountry: siteManifest.company.countryCode },
    areaServed: siteManifest.areasServed, description: siteManifest.description, image: `${siteUrl}${siteManifest.image}`,
  };
  const { pageMeta, sitePages } = createPaths(JSON.parse(await readFile("src/data/renovaties.json", "utf8")), developments);
  const v14Pages = [
    ...sitePages().map((page) => ({ ...page, output: page.url === "/" ? "index.html" : `${page.url.slice(1)}/index.html` })),
    { url: "/404", key: NOT_FOUND, ...pageMeta(NOT_FOUND), output: "404.html", noindex: true, notFound: true },
  ];
  for (const page of v14Pages) {
    if (outputs.has(page.output)) throw new Error(`Duplicate page output: ${page.output}`);
    outputs.add(page.output);
    const home = page.url === "/";
    const canonical = escapeHtml(`${siteUrl}${page.canonical ?? page.url}`);
    const title = escapeHtml(page.title), description = escapeHtml(page.description);
    const indexable = allowIndexing && !page.noindex;
    // Oude adressen van vóór 2026 blijven werken; een onbekend adres toont de 404-pagina van het ontwerp.
    const legacyRedirect = page.notFound ? `<script>
      if (location.pathname.startsWith("/diensten/")) location.replace("/renovaties" + location.search + location.hash);
      else if (location.pathname.startsWith("/realisaties/")) location.replace("/projecten" + location.search + location.hash);
      else if (/^\\/faq\\/?$/.test(location.pathname)) location.replace("/woningscan#scanfaq12");
    </script>` : "";
    const html = `<!doctype html>
<html lang="nl-BE" data-site="${escapeHtml(siteUrl)}">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#111719" />
    <meta name="author" content="DIMAC" />
    <meta name="robots" content="${indexable ? "index, follow" : "noindex, nofollow"}" />
    <style>${BOOT_CSS}${FONT_CSS}</style>
    ${home ? `<script>${OPENING_SCRIPT}</script>` : ""}
    <link rel="preload" href="/media/v14/fonts/Manrope-Variable.woff2" as="font" type="font/woff2" crossorigin />
    ${home ? '<link rel="preload" href="/media/v14/keuze-renoveren.webp" as="image" type="image/webp" fetchpriority="high" />\n    <link rel="preload" href="/media/v14/keuze-woningscan.webp" as="image" type="image/webp" fetchpriority="high" />' : ""}
    ${STYLE_SHEETS.map((name) => `<link rel="stylesheet" href="/frontend/${name}.css" />`).join("\n    ")}
    ${siteEntry.imports.map((href) => `<link rel="modulepreload" href="${escapeHtml(href)}" />`).join("\n    ")}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="alternate icon" href="${BRAND.favicon}" type="image/png" />
    <link rel="apple-touch-icon" href="${brandAssetUrl(BRAND.icon192)}" />
    <link rel="manifest" href="${BRAND.manifest}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${escapeHtml(`${siteUrl}${page.image}`)}" />
    <meta property="og:locale" content="nl_BE" />
    <meta property="og:site_name" content="DIMAC" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${title}" />
    <meta name="twitter:image" content="${escapeHtml(siteUrl+page.image)}" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${!page.noindex ? `<script type="application/ld+json">${JSON.stringify(organization).replaceAll("<", "\\u003c")}</script>
    <script type="application/ld+json">${JSON.stringify({ "@context":"https://schema.org",
      "@type": page.key === "contact" ? "ContactPage" : page.key === "verhaal" ? "AboutPage" : "WebPage",
      name: page.title, description:page.description, url:siteUrl+(page.canonical ?? page.url),
      image:siteUrl+page.image, publisher:{"@id":organization["@id"]}, inLanguage:"nl-BE"
    }).replaceAll("<", "\\u003c")}</script>` : ""}
  </head>
  <body>
    ${legacyRedirect}
    ${shellBody(home)}
    <noscript><section style="padding:24px;background:#f3ede3;color:#152934"><h1>${title}</h1><p>${description}</p><p><a href="/renovaties/">Renovaties</a> · <a href="/woningscan/">Woningscan</a> · <a href="/contact/">Contact</a></p><p>De interactieve onderdelen vragen JavaScript. U bereikt DIMAC op ${escapeHtml(siteManifest.company.phone)} of via ${escapeHtml(siteManifest.company.email)}.</p></section></noscript>
    <script type="module" src="${escapeHtml(siteEntry.file)}"></script>
  </body>
</html>
`;
    await mkdir(path.dirname(`dist/${page.output}`), { recursive: true });
    await writeFile(`dist/${page.output}`, html);
  }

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
  const sitemap = [...v14Pages, ...pages].filter((page) => !page.noindex && !page.canonical).map((page) => page.url);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemap.map((url) => `  <url><loc>${escapeHtml(`${siteUrl}${url}`)}</loc></url>`),
    "</urlset>",
  ].join("\n");
  await writeFile("dist/sitemap.xml", xml);
}
