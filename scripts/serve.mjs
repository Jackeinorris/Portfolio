// Zero-dependency static server for local preview (production serving is Cloudflare).
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { videoPlan } from "../worker/index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
};

async function lookup(file) {
  try {
    return await fs.stat(file);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
}

async function serve(root, req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return res.writeHead(400).end();
  }
  if (pathname.includes("\0")) return res.writeHead(400).end();
  let file = path.join(root, pathname);
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end("Forbidden");

  let status = 200;
  let info = await lookup(file);
  if (info?.isDirectory()) {
    file = path.join(file, "index.html");
    info = await lookup(file);
  } else if (!info && !path.extname(file)) {
    file += ".html"; // /about resolve para /about.html, como na produção.
    info = await lookup(file);
  }
  if (!info?.isFile()) {
    status = 404;
    file = path.join(root, "404.html");
    info = await lookup(file);
    if (!info?.isFile()) return res.writeHead(404).end("Not found");
  }

  // HEAD usa só o stat. No GET, tamanho, validador e bytes vêm do mesmo arquivo aberto.
  const handle = req.method === "HEAD" ? null : await fs.open(file, "r");
  try {
    if (handle) info = await handle.stat();
    const ext = path.extname(file).toLowerCase();
    let range = null;
    if (ext === ".mp4") {
      const request = new Request("http://localhost/", { method: req.method, headers: req.headers });
      const plan = videoPlan(request, {
        size: info.size,
        httpEtag: `"${info.ino}-${info.size}-${info.mtimeMs}"`,
        writeHttpMetadata() {},
      });
      // Na pasta de trabalho, revalide a cada edição em vez de guardar o MP4 por um dia.
      plan.headers.set("cache-control", "no-cache");
      res.writeHead(plan.status, Object.fromEntries(plan.headers));
      if (plan.status === 304 || plan.status === 416) return res.end();
      range = plan.range;
    } else {
      res.writeHead(status, {
        "Content-Type": TYPES[ext] || "application/octet-stream",
        "Content-Length": info.size,
      });
    }
    if (!handle) return res.end();
    // start e end são inclusivos. A pipeline para de ler quando o visitante fecha ou avança o vídeo.
    await pipeline(handle.createReadStream(range ?? {}), res);
  } finally {
    await handle?.close();
  }
}

export function createPreviewServer(directory = ROOT) {
  const root = path.resolve(directory);
  return http.createServer((req, res) => {
    serve(root, req, res).catch(error => {
      if (res.headersSent || res.destroyed) return res.destroy();
      res.writeHead(error.code === "ENOENT" ? 404 : 500).end();
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  createPreviewServer().listen(PORT, () => console.log(`Serving ${ROOT} at http://localhost:${PORT}`));
}
