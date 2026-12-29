import path from "node:path";
import { readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadEnvFile } from "node:process";
import json from "@rollup/plugin-json";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import { discoverPages } from "./scripts/discover-pages.js";
import frontendSite from "./scripts/rollup-frontend-site.js";
import { transpileTypescript } from "./scripts/transpile-typescript.js";

loadEnvFile(".env");
const siteManifest = JSON.parse(readFileSync("src/manifest.json", "utf8"));
const buildConfig = {
  siteUrl: (process.env.DIMAC_SITE_URL || siteManifest.siteUrl).replace(/\/+$/, ""),
  allowIndexing: process.env.DIMAC_ALLOW_INDEXING === "true",
  supabaseUrl: process.env.SUPABASE_URL,
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
};
let parsedSupabaseUrl;
try {
  parsedSupabaseUrl = new URL(buildConfig.supabaseUrl);
} catch (error) {
  if (!(error instanceof TypeError)) throw error;
  throw new Error("SUPABASE_URL must be an HTTP(S) URL");
}
if (!/^https?:$/.test(parsedSupabaseUrl.protocol) || parsedSupabaseUrl.username || parsedSupabaseUrl.password) {
  throw new Error("SUPABASE_URL must be an HTTP(S) URL without credentials");
}
if (!buildConfig.supabasePublishableKey?.startsWith("sb_publishable_")) {
  throw new Error("SUPABASE_PUBLISHABLE_KEY must be a public publishable key");
}

const { sitePages } = await import(pathToFileURL(path.resolve("src/frontend/v14/paths.js")));
const routes = new Map(sitePages().map(page => [page.url, page]));
const pages = discoverPages().map(page => ({ ...page, publicSite: routes.has(page.url) }));
const entry = path.resolve("src/frontend/v14/entry.js");
const virtualPrefix = "\0dimac-page:";
const constantsPath = path.resolve("src/lib/constants.ts");
export default {
  input: Object.fromEntries(pages.map((page) => [page.name, `${virtualPrefix}${page.name}`])),
  // A lazily loaded chunk may import from a page entry. Without this, Rollup moves the page into a separate chunk
  // behind a facade, import.meta.url no longer matches the page's script tag and the page never starts.
  preserveEntrySignatures: "allow-extension",
  // TypeScript's decorator helpers reference top-level `this`, which is undefined in ES modules.
  moduleContext: (id) => id.endsWith(".ts") ? "(void 0)" : undefined,
  external: (id, importer) => Boolean(importer && /[/\\]node_modules[/\\]jspdf[/\\]/.test(importer)
    && ["canvg", "dompurify", "html2canvas"].includes(id)),
  output: {
    dir: "dist/frontend",
    format: "es",
    sourcemap: true,
    // Houd de browserclient van Supabase apart, ook als alleen het dashboard hem direct nodig heeft.
    manualChunks(id) {
      if (id.replaceAll("\\", "/").includes("/node_modules/@supabase/")) return "supabase";
    },
    entryFileNames: "[name]-[hash].js",
    chunkFileNames: "[name]-[hash].js",
    assetFileNames: "[name]-[hash][extname]",
  },
  plugins: [
    {
      name: "clean-dist",
      buildStart() {
        return rm(path.resolve("dist"), { recursive: true, force: true });
      },
    },
    {
      name: "build-constants",
      resolveId(source, importer) {
        if (!importer || importer.startsWith("\0")) return null;
        const resolved = path.resolve(path.dirname(importer), source);
        if (resolved === constantsPath || `${resolved}.ts` === constantsPath) return constantsPath;
        return null;
      },
      load(id) {
        if (path.resolve(id) !== constantsPath) return null;
        const values = {
          "process.env.DIMAC_SITE_URL": buildConfig.siteUrl,
          "process.env.DIMAC_ALLOW_INDEXING": String(buildConfig.allowIndexing),
          "process.env.SUPABASE_URL": buildConfig.supabaseUrl,
          "process.env.SUPABASE_PUBLISHABLE_KEY": buildConfig.supabasePublishableKey,
        };
        let code = readFileSync(constantsPath, "utf8");
        for (const [expression, value] of Object.entries(values)) {
          code = code.replaceAll(expression, JSON.stringify(value));
        }
        return code;
      },
    },
    {
      name: "page-entries",
      resolveId(id) {
        if (id.startsWith(virtualPrefix)) return id;
      },
      load(id) {
        if (!id.startsWith(virtualPrefix)) return;
        const page = pages.find((item) => item.name === id.slice(virtualPrefix.length));
        if (!page) throw new Error(`Unknown page entry: ${id}`);
        if (page.publicSite) return `import ${JSON.stringify(entry)};`;
        return [
          `import ${JSON.stringify(path.resolve(page.file))};`,
          `import { html } from ${JSON.stringify(path.resolve("src/frontend/shared.ts"))};`,
          `import { registerPage } from ${JSON.stringify(path.resolve("src/frontend/start-page.ts"))};`,
          `export const route = registerPage(import.meta.url, () => html\`<dimac-page-${page.name}></dimac-page-${page.name}>\`, ${JSON.stringify(page.style)}, ${page.needsForms});`,
        ].join("\n");
      },
    },
    // Compact: de gegevensbestanden reizen mee in het eerste JavaScript van een pagina.
    json({ compact: true }),
    {
      name: "page-preload-manifest",
      generateBundle(_options, bundle) {
        const manifest = {};
        for (const { name } of pages) {
          const entry = Object.values(bundle).find((chunk) => chunk.type === "chunk" && chunk.isEntry && chunk.name === name);
          if (!entry || entry.type !== "chunk") throw new Error(`Missing page entry: ${name}`);
          const imports = new Set();
          const visit = (chunk) => {
            for (const file of chunk.imports) {
              if (imports.has(file)) continue;
              imports.add(file);
              if (bundle[file]?.type === "chunk") visit(bundle[file]);
            }
          };
          visit(entry);
          manifest[name] = { file: `/frontend/${entry.fileName}`, imports: [...imports].map((file) => `/frontend/${file}`) };
        }
        this.emitFile({ type: "asset", fileName: "page-manifest.json", source: JSON.stringify(manifest) });
      },
    },
    nodeResolve({ browser: true, extensions: [".mjs", ".js", ".ts", ".json", ".node"] }),
    {
      name: "typescript",
      transform(code, id) {
        if (!id.endsWith(".ts")) return null;
        const result = transpileTypescript(code, id, { sourceMap: true, inlineSources: true });
        return { code: result.outputText, map: result.sourceMapText };
      },
    },
    frontendSite(pages, { ...buildConfig, routes }),
  ],
};
