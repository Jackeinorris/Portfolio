// Opcional. O build semanal e o deploy usam a edição integrada versionada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { verifyMapVideos } from "./map-videos.mjs";
import { optimizedPair } from "./optimized-pair.mjs";
import { checkReferences } from "./check-references.mjs";
import { isPublic } from "./package-site.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const RETURN_URL = "/#museu";
const IMAGES = "assets/images/optimized/";
const COVER = IMAGES + "og-museu-da-ilusao.jpg";
const normalize = text => text.replaceAll("\r\n", "\n");

function pageHead(count) {
  const url = "https://jvdiasfilms.com.br/mapa/";
  const common = {
    title: "Museu da Ilusão | Mapa interativo do pré-cinema",
    description: `Explore ${count} fichas sobre as origens do cinema. Concepção do mapa, interface e desenvolvimento por J. V. Dias.`,
    image: new URL("/" + COVER, url).href,
    "image:alt": "Lanterna mágica em gravura dourada, entre o taumatrópio e o zootrópio sobre fundo verde.",
  };
  const tags = (family, fields) => Object.entries(fields).map(([key, content]) => ({
    tag: "meta", attrs: { [family === "og" ? "property" : "name"]: family + ":" + key, content },
  }));
  return [
    { tag: "link", attrs: { rel: "canonical", href: url } },
    ...tags("og", { type: "website", locale: "pt_BR", url, ...common,
      "image:type": "image/jpeg", "image:width": "1200", "image:height": "630" }),
    ...tags("twitter", { card: "summary_large_image", ...common }),
    { tag: "style", injectTo: "head-prepend",
      children: "@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }" },
  ].map(tag => ({ injectTo: "head", ...tag }));
}

function readMedia(dir, name) {
  const file = path.join(dir, name);
  if (!fs.lstatSync(file, { throwIfNoEntry: false })?.isFile() ||
      fs.realpathSync(file) !== path.join(fs.realpathSync(dir), name)) {
    throw new Error("Mídia ausente, link ou capitalização incorreta: " + file);
  }
  const bytes = fs.readFileSync(file);
  if (!bytes.length) throw new Error("Mídia vazia: " + file);
  return name.endsWith(".svg") ? Buffer.from(normalize(bytes.toString())) : bytes;
}

// Confira também cartazes, GIFs e alternativas estáticas que o React escolhe em execução.
async function checkMedia(root, source, media) {
  const videos = await verifyMapVideos(root, { source });
  const remaining = new Set(videos.map(video => "media/videos/" + video.name));
  const images = new Map();
  for (const item of media) {
    if (!item.localPath) throw new Error("Mídia sem caminho: " + item.id);
    for (const name of [item.localPath, item.posterPath, item.reducedMotionPath]) {
      if (name === undefined) continue;
      if (!/^media\/(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|png|webp|svg|gif|mp4)$/.test(name)) {
        throw new Error("Caminho de mídia inválido: " + name);
      }
      if (name.endsWith(".mp4")) {
        if (!remaining.delete(name) || !item.posterPath) throw new Error("Confira vídeo e cartaz: " + name);
        continue;
      }
      if (images.has(name)) continue;
      const original = readMedia(path.join(source, "public"), name);
      if (!original.equals(readMedia(path.join(root, "mapa"), name))) {
        throw new Error("A mídia do portfólio diverge da origem: " + name);
      }
      try {
        await sharp(original).metadata();
      } catch (cause) {
        throw new Error("Imagem inválida: " + name, { cause });
      }
      images.set(name, original);
    }
  }
  if (remaining.size) throw new Error("Vídeos fora do catálogo: " + [...remaining].join(", "));
  return images;
}

async function prepareImages(media, images, write) {
  const thumbnails = {};
  const archiveImages = {};
  for (const { id, localPath, thumbnail, archive } of media) {
    const base = IMAGES + "mapa-" + path.parse(localPath).name;
    async function pair(name, width) {
      const [{ data: jpg }, { data: webp }] = await optimizedPair(images.get(localPath), width);
      write(name + ".jpg", jpg);
      write(name + ".webp", webp);
      return webp.length < jpg.length
        ? { jpg: "/" + name + ".jpg", webp: "/" + name + ".webp" }
        : { jpg: "/" + name + ".jpg" };
    }
    if (thumbnail) {
      await pair(base, thumbnail);
      thumbnails[localPath] = "/" + base;
    }
    if (archive) archiveImages[id] = await pair(base + "-acervo", archive);
  }
  return { thumbnails, archiveImages };
}

function checkBundle(output, head, source) {
  const names = new Set(output.map(file => file.fileName));
  const html = normalize(output.find(file => file.fileName === "index.html")?.source?.toString() ?? "");
  const entry = output.find(file => file.type === "chunk" && file.isEntry);
  const social = head.find(tag => tag.attrs?.property === "og:description");
  if (!entry || !html.includes("/mapa/" + entry.fileName) || !html.includes("/mapa/entrada.js") ||
      !html.includes(`href="${RETURN_URL}"`) || !html.includes(social.attrs.content)) {
    throw new Error("Entrada do mapa incompleta. Confira módulo, recuperação, retorno e prévia social.");
  }
  for (const file of output) {
    if (file.fileName !== "index.html" && !/^assets\/[\w.-]+$/.test(file.fileName)) {
      throw new Error("Caminho de saída inválido: " + file.fileName);
    }
    if (file.type !== "chunk") continue;
    if (file.code.includes("jsxDEV") || file.code.includes(path.resolve(source).replaceAll("\\", "/") + "/")) {
      throw new Error("Módulo de desenvolvimento ou com caminho local: " + file.fileName);
    }
    const { importedCss = [], importedAssets = [] } = file.viteMetadata ?? {};
    for (const ref of [...file.imports, ...file.dynamicImports, ...importedCss, ...importedAssets]) {
      if (!names.has(ref)) throw new Error(file.fileName + " depende de arquivo ausente: " + ref);
    }
  }
  return html;
}

// Só remova arquivos com hash vinculados à edição substituída.
function obsoleteAssets(root, files) {
  const base = path.join(root, "mapa/assets");
  const previous = fs.readdirSync(base).filter(name => /^[\w-]+-[\w-]+\.(?:js|css|pdf|png|svg|webp)$/.test(name));
  const oldEntry = path.join(root, "mapa/index.html");
  const links = [fs.existsSync(oldEntry) ? fs.readFileSync(oldEntry, "utf8") : "",
    ...previous.filter(name => /\.(js|css)$/.test(name)).map(name => fs.readFileSync(path.join(base, name), "utf8"))];
  return previous.filter(name => !files.has("mapa/assets/" + name) && links.some(text => text.includes(name)))
    .map(name => "mapa/assets/" + name);
}

// No mesmo volume, cada rename entrega o arquivo inteiro. As entradas vêm por último.
// Mantenha cópias até a última operação para desfazer uma troca interrompida.
function install(root, stage, files) {
  const backups = path.join(stage, "anterior");
  const changes = [];
  const obsolete = obsoleteAssets(root, files);
  try {
    for (const file of [...files, ...obsolete]) {
      const target = path.join(root, file);
      const next = path.join(stage, file);
      const backup = path.join(backups, file);
      if (fs.existsSync(target)) {
        if (!fs.lstatSync(target).isFile()) throw new Error("Destino inválido: " + file);
        if (files.has(file) && fs.readFileSync(target).equals(fs.readFileSync(next))) continue;
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.copyFileSync(target, backup);
      }
      if (files.has(file)) fs.renameSync(next, target);
      else fs.unlinkSync(target);
      changes.push({ target, backup });
    }
  } catch (error) {
    const failures = [];
    for (const { target, backup } of changes.reverse()) {
      try {
        if (fs.existsSync(backup)) fs.renameSync(backup, target);
        else fs.unlinkSync(target);
      } catch (failure) { failures.push(failure); }
    }
    if (failures.length) {
      const recovery = new AggregateError([error, ...failures], "Restauração parcial. Confira as cópias em " + backups);
      recovery.keepStage = true;
      throw recovery;
    }
    throw error;
  }
  return changes.length;
}

export async function importMap(root, source) {
  const contract = path.join(source, "scripts/portfolio.mjs");
  if (!fs.existsSync(contract)) throw new Error(
    "Use uma cópia do Atlas com scripts/portfolio.mjs. Execute npm run build:map -- <pasta-do-Atlas>.");
  const { inventory, compile } = await import(pathToFileURL(contract));
  const { version, pieces, media } = await inventory();
  if (version !== 1 || !Array.isArray(pieces) || !pieces.length || new Set(pieces).size !== pieces.length ||
      !Array.isArray(media) || !media.length) throw new Error("Inventário do Atlas inválido ou incompatível.");
  const images = await checkMedia(root, source, media);
  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const marker = /(<span data-museum-count>)\d+(<\/span>)/g;
  if (!home.includes('id="museu"') || home.match(marker)?.length !== 1) {
    throw new Error("Confira a seção do Museu e data-museum-count na home.");
  }
  const temp = path.join(root, "tmp");
  fs.mkdirSync(temp, { recursive: true });
  const stage = fs.mkdtempSync(path.join(temp, "importacao-mapa-"));
  const files = new Set();
  const keys = new Set();
  function write(file, content) {
    if (!isPublic(file) || keys.has(file.toLowerCase()) || !content.length) {
      throw new Error("Saída inválida, duplicada ou vazia: " + file);
    }
    const output = path.join(stage, file);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, content);
    files.add(file);
    keys.add(file.toLowerCase());
  }
  let cleanup = true;
  try {
    const options = await prepareImages(media, images, write);
    const head = pageHead(pieces.length);
    const output = await compile({
      ...options, returnUrl: RETURN_URL, head,
      stylesheet: fileURLToPath(new URL("./map-portfolio.css", import.meta.url)),
    });
    const html = checkBundle(output, head, source);
    for (const file of output) {
      if (file.fileName === "index.html") continue;
      write("mapa/" + file.fileName, file.type === "chunk" ? file.code : file.source);
    }
    write("mapa/entrada.js", readMedia(path.join(source, "public"), "entrada.js"));
    write("mapa/index.html", html);
    write("index.html", home.replace(marker, (_, open, close) => open + pieces.length + close));
    const targets = [...files];
    if (fs.existsSync(path.join(root, COVER))) targets.push(COVER);
    const fonts = path.join(root, "assets/fonts");
    if (fs.existsSync(fonts)) targets.push(...fs.readdirSync(fonts).map(file => "assets/fonts/" + file));
    const { errors } = checkReferences(stage, targets, file => file.startsWith("mapa/"));
    if (errors.length) throw new Error(errors.join("\n"));
    const changes = install(root, stage, files);
    return { pieces: pieces.length, thumbnails: Object.keys(options.thumbnails).length, changes };
  } catch (error) {
    cleanup = !error.keepStage;
    throw error;
  } finally {
    if (cleanup && path.dirname(stage) === temp && path.basename(stage).startsWith("importacao-mapa-")) {
      fs.rmSync(stage, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const source = path.resolve(ROOT, process.argv[2] || process.env.MAPA_SOURCE || "../Mapa");
  const { pieces, thumbnails, changes } = await importMap(ROOT, source);
  console.log(`Museu • ${pieces} fichas, ${thumbnails} miniaturas, ${changes} arquivos alterados.`);
}
