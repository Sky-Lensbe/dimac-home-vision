import { readFileSync } from "node:fs";
import path from "node:path";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import { discoverPages } from "./scripts/discover-pages.js";
import liteSite from "./scripts/rollup-lite-site.js";
import { transpileTypescript } from "./scripts/transpile-typescript.js";
const pages = discoverPages();
const virtualPrefix = "\0dimac-page:";
export default {
  input: Object.fromEntries(pages.map((page) => [page.name, `${virtualPrefix}${page.name}`])),
  // TypeScript's decorator helpers reference top-level `this`, which is undefined in ES modules.
  moduleContext: (id) => id.endsWith(".ts") ? "(void 0)" : undefined,
  external: (id, importer) => Boolean(importer && /[/\\]node_modules[/\\]jspdf[/\\]/.test(importer)
    && ["canvg", "dompurify", "html2canvas"].includes(id)),
  output: {
    dir: "dist/lite",
    format: "es",
    sourcemap: true,
    entryFileNames: "[name]-[hash].js",
    chunkFileNames: "[name]-[hash].js",
    assetFileNames: "[name]-[hash][extname]",
  },
  plugins: [
    {
      name: "page-entries",
      resolveId(id) {
        if (id.startsWith(virtualPrefix)) return id;
      },
      load(id) {
        if (!id.startsWith(virtualPrefix)) return;
        const page = pages.find((item) => item.name === id.slice(virtualPrefix.length));
        if (!page) throw new Error(`Unknown page entry: ${id}`);
        return [
          `import ${JSON.stringify(path.resolve(page.file))};`,
          `import { html } from ${JSON.stringify(path.resolve("src/lite/shared.ts"))};`,
          `import { registerPage } from ${JSON.stringify(path.resolve("src/lite/start-page.ts"))};`,
          `export const route = registerPage(import.meta.url, () => html\`<dimac-page-${page.name}></dimac-page-${page.name}>\`, ${JSON.stringify(page.style)}, ${page.needsForms});`,
        ].join("\n");
      },
    },
    {
      name: "site-manifest",
      load(id) {
        if (id !== path.resolve("src/manifest.json")) return;
        return `export default ${JSON.stringify(JSON.parse(readFileSync(id, "utf8")))};`;
      },
    },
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
          manifest[name] = { file: `/lite/${entry.fileName}`, imports: [...imports].map((file) => `/lite/${file}`) };
        }
        this.emitFile({ type: "asset", fileName: "page-manifest.json", source: JSON.stringify(manifest) });
      },
    },
    nodeResolve({ browser: true, extensions: [".mjs", ".js", ".json", ".node", ".ts"] }),
    {
      name: "typescript",
      transform(code, id) {
        if (!id.endsWith(".ts")) return null;
        const result = transpileTypescript(code, id, { sourceMap: true, inlineSources: true });
        return { code: result.outputText, map: result.sourceMapText };
      },
    },
    liteSite(pages),
  ],
};
