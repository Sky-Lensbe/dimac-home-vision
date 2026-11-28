import alias from "@rollup/plugin-alias";
import commonjs from "@rollup/plugin-commonjs";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import swc from "@rollup/plugin-swc";
import { minify } from "@swc/core";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
export default {
  input: "src/lite/main.ts",
  output: {
    dir: "dist/lite",
    format: "es",
    sourcemap: true,
    entryFileNames: "main.js",
    chunkFileNames: "[name]-[hash].js",
    assetFileNames: "[name]-[hash][extname]",
  },
  plugins: [
    {
      name: "route-preload-manifest",
      generateBundle(_options, bundle) {
        const routes = {};
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "chunk" || !chunk.facadeModuleId) continue;
          const name = path.basename(chunk.facadeModuleId, ".ts");
          if (["home", "pages", "quickscan", "admin"].includes(name)) {
            routes[name] = [chunk.fileName, ...chunk.imports.filter((file) => file !== "main.js")].map((file) => `/lite/${file}`);
          }
        }
        if (Object.keys(routes).length !== 4) throw new Error("Missing route chunks in preload manifest");
        this.emitFile({ type: "asset", fileName: "route-manifest.json", source: JSON.stringify(routes) });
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
          parser: { syntax: "typescript" },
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
