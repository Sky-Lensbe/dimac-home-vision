import { cp, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { transform } from "@swc/core";

await mkdir("dist/lite", { recursive: true });
for (const name of ["pages", "forms", "quickscan", "admin"]) {
  await cp(`src/lite/${name}.css`, `dist/lite/${name}.css`);
}
await cp("src/assets", "dist/assets", { recursive: true });
await cp("public", "dist", { recursive: true, force: true });

const sharedCss = await readFile("src/lite/shared.css", "utf8");
const manifest = JSON.parse(
  await readFile("dist/lite/page-manifest.json", "utf8"),
);
const allowIndexing = process.env.VITE_ALLOW_INDEXING === "true";
const siteUrl = (process.env.VITE_SITE_URL || "https://www.dimac.be").replace(
  /\/+$/,
  "",
);
const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const config = JSON.stringify({ siteUrl, allowIndexing }).replaceAll(
  "<",
  "\\u003c",
);

const pages = [
  { name: "home", source: "src/index.html", output: "index.html", url: "/" },
  { name: "projects", url: "/projecten" },
  { name: "renovation", url: "/totaalrenovaties" },
  { name: "woningscan", url: "/woningscan" },
  { name: "about", url: "/over" },
  { name: "contact", url: "/contact" },
  { name: "privacy", url: "/privacy" },
  { name: "cookies", url: "/cookies" },
  { name: "terms", url: "/algemene-voorwaarden" },
  { name: "legal-notice", url: "/wettelijke-vermeldingen" },
  { name: "quickscan", url: "/woningscan/quickscan" },
  { name: "admin", url: "/admin/quickscan", noindex: true },
  { name: "not-found", output: "404.html", url: "/", noindex: true },
];

const developmentSource = await readFile("src/data/developments.ts", "utf8");
const developmentModule = await transform(developmentSource, {
  jsc: { parser: { syntax: "typescript" }, target: "es2022" },
  module: { type: "es6" },
});
const { developments } = await import(
  `data:text/javascript;base64,${Buffer.from(developmentModule.code).toString("base64")}`
);
const slugs = new Set();
for (const project of developments) {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) ||
    slugs.has(project.slug)
  ) {
    throw new Error(`Invalid or duplicate project slug: ${project.slug}`);
  }
  slugs.add(project.slug);
  pages.push({
    name: "project-detail",
    url: `/projecten/${project.slug}`,
    project,
  });
}

for (const page of pages) {
  const source = page.source ?? `src/pages-html/${page.name}.html`;
  const output = page.output ?? `${page.url.slice(1)}/index.html`;
  let html = await readFile(source, "utf8");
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
  const needsForms = [
    "contact",
    "renovation",
    "woningscan",
    "quickscan",
    "admin",
  ].includes(page.name);
  const css =
    page.name === "quickscan" || page.name === "admin" ? page.name : "pages";
  const head = [
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="theme-color" content="#f7f5f1" />',
    '<meta name="author" content="Dimac" />',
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
  if (page.name === "not-found") {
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
      await unlink(`dist/projecten/${slug}/index.html`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
await writeFile(projectManifest, JSON.stringify([...slugs]));
