import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("dist/lite", { recursive: true });
await cp("src/index.html", "dist/index.html");
for (const name of ["pages", "forms", "quickscan", "admin"]) {
  await cp(`src/lite/${name}.css`, `dist/lite/${name}.css`);
}
await cp("src/assets", "dist/assets", { recursive: true });
await cp("public", "dist", { recursive: true, force: true });

const html = await readFile("dist/index.html", "utf8");
const sharedCss = await readFile("src/lite/shared.css", "utf8");
const routeManifest = await readFile("dist/lite/route-manifest.json", "utf8");
const allowIndexing = process.env.VITE_ALLOW_INDEXING === "true";
const indexing = allowIndexing ? "index, follow" : "noindex, nofollow";
const siteUrl = JSON.stringify(process.env.VITE_SITE_URL || "https://www.dimac.be");
const outputHtml = html
  .replace("__DIMAC_SHARED_CSS__", () => sharedCss)
  .replace("__DIMAC_ROUTE_MANIFEST__", () => routeManifest)
  .replace("__DIMAC_SITE_URL__", siteUrl)
  .replace("__DIMAC_ALLOW_INDEXING__", String(allowIndexing))
  .replace("content=\"noindex, nofollow\"", `content=\"${indexing}\"`);
await writeFile("dist/index.html", outputHtml);
await writeFile("dist/robots.txt", allowIndexing ? "User-agent: *\nAllow: /\nSitemap: https://www.dimac.be/sitemap.xml\n" : "User-agent: *\nDisallow: /\n");
await writeFile(
  "dist/404.html",
  outputHtml.replace(
    "<dimac-app></dimac-app>",
    `<script>location.replace("/?dimac-route="+encodeURIComponent(location.pathname+location.search+location.hash));</script><dimac-app></dimac-app>`,
  ),
);
