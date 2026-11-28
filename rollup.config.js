import alias from "@rollup/plugin-alias";
import commonjs from "@rollup/plugin-commonjs";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import swc from "@rollup/plugin-swc";
import { minify } from "@swc/core";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const pages = ["home", "projects", "project-detail", "renovation", "woningscan", "about", "contact", "privacy", "cookies", "terms", "legal-notice", "quickscan", "admin", "not-found"];
export default {
  input: Object.fromEntries(pages.map((name) => [name, `src/lite/entries/${name}.ts`])),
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
      name: "page-preload-manifest",
      generateBundle(_options, bundle) {
        const manifest = {};
        for (const name of pages) {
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
    alias({ entries: [{ find: "@", replacement: path.resolve(root, "src") }] }),
    nodeResolve({ browser: true, extensions: [".mjs", ".js", ".json", ".node", ".ts"] }),
    commonjs(),
    swc({
      include: /\.[jt]sx?$/,
      swc: {
        minify: true,
        jsc: {
          parser: { syntax: "typescript", decorators: true },
          transform: { decoratorVersion: "2023-11" },
          target: "es2020",
        },
        module: { type: "es6" },
      },
    }),
    {
      name: "minify-bundles",
      async renderChunk(code) {
        return minify(code, { module: true, compress: true, mangle: true, sourceMap: true });
      },
    },
  ],
};
