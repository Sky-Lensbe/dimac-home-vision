import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const argv = process.argv.slice(2);
const cliPort =
  argv.find((arg) => arg.startsWith("--port="))?.split("=")[1] ??
  (argv[argv.indexOf("--port") + 1] ?? "");
const port = Number(process.env.PORT || cliPort || argv[0] || 8088);
const mime = new Map([
  [".avif", "image/avif"],
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".ttf", "font/ttf"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
]);

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method Not Allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400);
    response.end("Bad Request");
    return;
  }

  const requestedFile = path.resolve(root, `.${pathname}`);
  if (!requestedFile.startsWith(`${root}${path.sep}`) && requestedFile !== root) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  let file = requestedFile;
  let status = 200;
  try {
    const info = await stat(file);
    if (info.isDirectory()) file = path.join(file, "index.html");
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") {
      console.error("Failed to inspect requested file.", error);
      response.writeHead(500);
      response.end("Internal Server Error");
      return;
    }
    if (path.extname(pathname)) {
      response.writeHead(404);
      response.end("Not Found");
      return;
    }
    file = path.join(root, "404.html");
    status = 404;
  }

  try {
    const content = await readFile(file);
    response.writeHead(status, {
      "Cache-Control": "no-store",
      "Content-Type": mime.get(path.extname(file)) ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") {
      console.error("Failed to read requested file.", error);
      response.writeHead(500);
      response.end("Internal Server Error");
      return;
    }
    if (!path.extname(pathname)) {
      try {
        const notFound = await readFile(path.join(root, "404.html"));
        response.writeHead(404, { "Cache-Control": "no-store", "Content-Type": mime.get(".html"), "X-Content-Type-Options": "nosniff" });
        response.end(request.method === "HEAD" ? undefined : notFound);
        return;
      } catch (notFoundError) {
        if (notFoundError.code !== "ENOENT") {
          console.error("Failed to read the error page.", notFoundError);
          response.writeHead(500);
          response.end("Internal Server Error");
          return;
        }
      }
    }
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(request.method === "HEAD" ? undefined : "Not Found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Serving the frontend at http://127.0.0.1:${port}/`);
});
