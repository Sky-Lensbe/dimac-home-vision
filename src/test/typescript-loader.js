import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { transpileTypescript } from "../../scripts/transpile-typescript.js";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".")) {
    const url = new URL(specifier, context.parentURL);
    for (const suffix of ["", ".ts"]) {
      const candidate = new URL(url.href);
      candidate.pathname += suffix;
      try {
        if ((await stat(fileURLToPath(candidate))).isFile()) return { url: candidate.href, shortCircuit: true };
      } catch (error) {
        if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  const parsed = new URL(url);
  if (parsed.protocol === "file:" && parsed.pathname.endsWith(".ts")) {
    const source = await readFile(fileURLToPath(parsed), "utf8");
    const output = transpileTypescript(source, fileURLToPath(parsed), { inlineSourceMap: true, inlineSources: true });
    return { format: "module", source: output.outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
