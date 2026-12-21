// A prévia usa a edição local. A publicação lê só o commit conferido por deploy.mjs.
// Nem a raiz do repositório nem o manifesto ficam no diretório entregue ao Wrangler.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkReferences } from "./check-references.mjs";
import { videoBucket } from "./map-videos.mjs";
import { VIDEO_FILES } from "../worker/video-files.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const RUNTIME = ["wrangler.jsonc", "worker/index.mjs", "worker/video-files.mjs"];
const REQUIRED = [
  "_headers", "404.html", "index.html", "about.html", "robots.txt", "sitemap.xml",
  "ensaios/index.html", "ensaios/post.html", "ensaios/feed.xml",
  "teleprompter/index.html", "teleprompter/privacy.html",
  "assets/docs/curriculo-j-v-dias.pdf", "mapa/index.html", "mapa/entrada.js",
  ...VIDEO_FILES.map(name => "mapa/media/videos/" + name),
];
const PUBLIC = [
  /^google[a-f0-9]+\.html$/,
  /^(?:projects|ensaios)\/[a-z0-9-]+\.html$/,
  /^css\/(?:[\p{L}\d _-]+\/)*[\p{L}\d ._-]+\.css$/u,
  /^js\/(?:[\p{L}\d _-]+\/)*[\p{L}\d ._-]+\.js$/u,
  /^assets\/fonts\/[\w-]+(?:\.woff2|-OFL\.txt)$/,
  /^assets\/images\/(?:Favicon\.png|apple-touch-icon\.png|foto-perfil\.jpeg|logo\.svg)$/,
  /^assets\/images\/optimized\/(?:[\w-]+\/)*[\w.-]+\.(?:avif|jpe?g|png|svg|webp)$/,
  /^assets\/videos\/[\w-]+\.mp4$/,
  /^mapa\/assets\/[\w.-]+\.(?:js|css|pdf|png|svg|webp)$/,
  /^mapa\/media\/(?:[\w-]+\/)*[\w.-]+\.(?:gif|jpe?g|mp4|png|svg|webp)$/,
];

export function isPublic(file) {
  return !file.split("/").some(part => part.startsWith(".")) &&
    (REQUIRED.includes(file) || PUBLIC.some(pattern => pattern.test(file)));
}

function localCopy(root, dest, file) {
  const input = path.join(root, file);
  const output = path.join(dest, file);
  if (!fs.lstatSync(input).isFile() || fs.realpathSync(input) !== path.join(fs.realpathSync(root), file)) {
    throw new Error("Arquivo local inválido ou link simbólico: " + file);
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  if (/\.(?:css|html|js|mjs|jsonc|svg|txt|xml)$/.test(file) || file === "_headers") {
    fs.writeFileSync(output, fs.readFileSync(input, "utf8").replaceAll("\r\n", "\n"));
  } else {
    fs.copyFileSync(input, output);
  }
}

function stage(root, dir, commit) {
  const env = commit ? { ...process.env, GIT_INDEX_FILE: path.join(dir, "index.git") } : process.env;
  const git = (args, input) => execFileSync("git", args, {
    cwd: root, env, input, encoding: "utf8", windowsHide: true, maxBuffer: 8 * 1024 * 1024,
  });
  const list = (...args) => git(["ls-files", "-z", ...args]).split("\0").filter(Boolean);
  const copy = (files, dest) => {
    if (!commit) {
      for (const file of files) localCopy(root, dest, file);
      return;
    }
    // O índice temporário não toca nos arquivos preparados por git add.
    const prefix = dest.replaceAll("\\", "/") + "/";
    git(["-c", "core.longpaths=true", "-c", "core.autocrlf=false", "checkout-index",
      "--prefix=" + prefix, "-z", "--stdin"], files.join("\0") + "\0");
  };

  if (commit) {
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(commit)) throw new Error("Commit inválido.");
    git(["read-tree", commit]);
  }
  const config = [...RUNTIME, ".assetsignore"];
  // No Windows, o Git pode materializar um link simbólico como arquivo de texto.
  const candidates = [];
  for (const record of list("--stage")) {
    const file = record.slice(record.indexOf("\t") + 1);
    if (!isPublic(file) && !config.includes(file)) continue;
    if (!/^100(?:644|755) [0-9a-f]+ 0\t/.test(record)) throw new Error("Entrada inválida no índice Git: " + file);
    candidates.push(file);
  }
  copy(config, dir);
  const exclude = "--exclude-from=" + path.join(dir, ".assetsignore");
  const skip = new Set(list("--cached", "--ignored", exclude));
  if (!commit) {
    candidates.push(...list("--others", "--exclude-standard", exclude));
    for (const file of list("--deleted")) skip.add(file);
  }
  const files = candidates.filter(file => isPublic(file) && !skip.has(file)).sort();
  if (new Set(files.map(file => file.toLowerCase())).size !== files.length) {
    throw new Error("Há arquivos públicos que diferem apenas em maiúsculas e minúsculas.");
  }
  const missing = REQUIRED.filter(file => !files.includes(file));
  if (missing.length) throw new Error("Ausentes do pacote: " + missing.join(", "));
  const dist = path.join(dir, "dist");
  copy(files, dist);
  return files;
}

function describe(root, file) {
  const full = path.join(root, file);
  if (!fs.lstatSync(full).isFile()) throw new Error("Arquivo inválido no pacote: " + file);
  const data = fs.readFileSync(full);
  return { path: file, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

// fn recebe uma pasta exclusiva desta execução, inclusive durante o envio.
// Um erro de validação impede a chamada e preserva o último manifesto válido.
export function withSitePackage(root, commit, fn) {
  const temp = fs.realpathSync(os.tmpdir());
  const dir = fs.mkdtempSync(path.join(temp, "portfolio-site-"));
  try {
    const files = stage(root, dir, commit);
    const dist = path.join(dir, "dist");
    const runtime = RUNTIME.map(file => describe(dir, file));
    const config = JSON.parse(fs.readFileSync(path.join(dir, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, ""));
    if (config.assets?.directory !== "./dist" || config.main !== "worker/index.mjs") {
      throw new Error("Confira a pasta de ativos e o Worker no wrangler.jsonc.");
    }
    const manifest = { commit, runtime, files: files.map(file => describe(dist, file)) };
    const { errors, count } = checkReferences(dist, files);
    if (errors.length) throw new Error("Referências inválidas no pacote:\n" + errors.join("\n"));
    return fn({ dir, dist, manifest, count, config });
  } finally {
    if (path.dirname(dir) === temp && path.basename(dir).startsWith("portfolio-site-")) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

export function saveManifest({ manifest, count }) {
  const name = manifest.commit ? manifest.commit + ".json" : "local.json";
  const dest = path.join("output", "publicacao", name);
  fs.mkdirSync(path.join(ROOT, path.dirname(dest)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, dest), JSON.stringify(manifest, null, 2) + "\n");
  console.log(manifest.files.length - 1, "ativos, _headers e", count, "referências conferidas.");
  console.log("Manifesto:", dest);
}

export function runWrangler(dir, args) {
  const cli = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
  const result = spawnSync(process.execPath, [cli, ...args, "--config", path.join(dir, "wrangler.jsonc")],
    { cwd: dir, stdio: "inherit", windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("O Wrangler não concluiu a operação.");
}

// O estado do R2 fica ao lado de dist, dentro da pasta descartável desta prévia.
export function previewPackage({ dir, dist, config }, run = runWrangler) {
  const bucket = videoBucket(config);
  const local = ["--local", "--persist-to", path.join(dir, "preview-state")];
  for (const name of VIDEO_FILES) {
    run(dir, ["r2", "object", "put", bucket + "/" + name, ...local,
      "--file", path.join(dist, "mapa/media/videos", name), "--content-type", "video/mp4"]);
  }
  run(dir, ["dev", ...local, "--ip", "127.0.0.1", "--port", "3001", "--show-interactive-dev-session=false"]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    withSitePackage(ROOT, null, pkg => {
      saveManifest(pkg);
      if (process.argv.includes("--preview")) previewPackage(pkg);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
