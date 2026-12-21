// Inventário local por padrão. Só --remote lê o R2, sem modificar o bucket.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { VIDEO_FILES } from "../worker/video-files.mjs";

export function videoBucket(config) {
  const bucket = config.r2_buckets?.find(entry => entry.binding === "MAPA_VIDEOS")?.bucket_name;
  if (!bucket || !/^[a-z0-9][a-z0-9-]*$/.test(bucket)) {
    throw new Error("Confira o bucket de MAPA_VIDEOS em wrangler.jsonc.");
  }
  return bucket;
}

async function describe(dir, name) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new Error("Vídeo ausente em " + file);
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of fs.createReadStream(file)) {
    hash.update(chunk);
    bytes += chunk.length;
  }
  if (!bytes) throw new Error("Vídeo vazio em " + file);
  return { name, bytes, sha256: hash.digest("hex") };
}

async function compare(original, dir, label) {
  const copy = await describe(dir, original.name);
  if (copy.bytes !== original.bytes || copy.sha256 !== original.sha256) {
    throw new Error(`${copy.name} diverge em ${label}. Portfólio (${original.bytes} bytes, SHA-256 ${original.sha256}), ` +
      `${label} (${copy.bytes} bytes, SHA-256 ${copy.sha256}). Confira as cópias antes de trocar o vídeo.`);
  }
}

async function compareR2(root, videos) {
  const config = path.join(root, "wrangler.jsonc");
  const bucket = videoBucket(JSON.parse(fs.readFileSync(config, "utf8").replace(/^\s*\/\/.*$/gm, "")));
  const cli = path.join(root, "node_modules", "wrangler", "bin", "wrangler.js");
  const temp = fs.realpathSync(os.tmpdir());
  const relative = path.relative(fs.realpathSync(root), temp);
  if (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep)) {
    throw new Error("Use uma pasta temporária fora do portfólio para conferir o R2.");
  }
  const dir = fs.mkdtempSync(path.join(temp, "portfolio-r2-"));
  try {
    for (const video of videos) {
      const file = path.join(dir, video.name);
      execFileSync(process.execPath, [cli, "r2", "object", "get", bucket + "/" + video.name,
        "--remote", "--file", file, "--config", config], { cwd: root, stdio: "inherit", windowsHide: true });
      await compare(video, dir, "R2");
      fs.unlinkSync(file);
    }
  } finally {
    if (path.dirname(dir) === temp && path.basename(dir).startsWith("portfolio-r2-")) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

export async function verifyMapVideos(root, { source, remote = false } = {}) {
  const videos = [];
  for (const name of VIDEO_FILES) {
    const video = await describe(path.join(root, "mapa", "media", "videos"), name);
    if (source) await compare(video, path.join(source, "public", "media", "videos"), "projeto Mapa");
    videos.push(video);
  }
  if (remote) await compareR2(root, videos);
  return videos;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const { values, positionals } = parseArgs({ options: { remote: { type: "boolean" } }, allowPositionals: true });
    if (positionals.length > 1) throw new Error("Use node scripts/map-videos.mjs [pasta-do-Mapa] [--remote]");
    const root = fileURLToPath(new URL("../", import.meta.url));
    const source = positionals[0] && path.resolve(positionals[0]);
    const videos = await verifyMapVideos(root, { source, remote: values.remote });
    for (const { name, bytes, sha256 } of videos) console.log(name, bytes, "bytes", sha256);
    if (source) console.log("Os vídeos coincidem com o projeto Mapa.");
    if (values.remote) console.log("Os vídeos coincidem com o R2.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
