import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { optimizedPair } from "./optimized-pair.mjs";

const DIRECTORY = "assets/images/optimized/og-ensaios";
const FALLBACK = "assets/images/optimized/og-ensaios.jpg";
// Composição em dobro para preservar os traços finos da rubrica na redução.
const WIDTH = 2400;
const HEIGHT = 1260;

export function validateShareCrop(post, fail) {
  const crop = post.shareCrop;
  if (crop === undefined) return;
  if (!post.coverImage || !crop || typeof crop !== "object" || Array.isArray(crop)) {
    fail("shareCrop requires a coverImage and an object with x, y or zoom.");
  }
  for (const [key, value] of Object.entries(crop)) {
    if (!["x", "y", "zoom"].includes(key)) fail(`unknown shareCrop field: ${key}`);
    const [min, max] = key === "zoom" ? [1, 3] : [0, 100];
    if (!Number.isFinite(value) || value < min || value > max) {
      fail(`shareCrop.${key} must be a number between ${min} and ${max}.`);
    }
  }
}

function position(post) {
  // Por padrão, acompanha o object-position da lista (palavras-chave e porcentagens).
  let [x, y] = (post.coverPosition || "center").trim().toLowerCase().split(/\s+/);
  if (x === "top" || x === "bottom" || y === "left" || y === "right") [x, y] = [y, x];
  const percent = (value) => {
    if (value === "top" || value === "left") return 0;
    if (value === "bottom" || value === "right") return 100;
    return /^\d+(?:\.\d+)?%$/.test(value) ? Math.min(100, parseFloat(value)) : 50;
  };
  return { x: percent(x), y: percent(y), zoom: 1, ...post.shareCrop };
}

async function signature(svg) {
  const mark = await sharp(svg).resize(332).ensureAlpha()
    .linear([0, 0, 0, 0.94], [255, 255, 239, 0]).png().toBuffer({ resolveWithObject: true });
  const left = 102;
  const top = HEIGHT - 78 - mark.info.height;
  const shadow = await sharp(mark.data).extend({ top: 36, bottom: 36, left: 36, right: 36, background: "#0000" })
    .linear([0, 0, 0, 1], [0, 0, 0, 0]).blur(12).png().toBuffer();
  const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="460">
    <radialGradient id="shade" cx="0%" cy="100%" r="100%">
      <stop stop-color="#050402" stop-opacity=".68"/>
      <stop offset="1" stop-color="#050402" stop-opacity="0"/>
    </radialGradient>
    <rect width="700" height="460" fill="url(#shade)"/>
  </svg>`);
  return [
    { input: shade, left: 0, top: HEIGHT - 460 },
    { input: shadow, left: left - 36, top: top - 30 },
    { input: mark.data, left, top },
  ];
}

async function compose(source, cropWidth, { x, y, zoom }, overlays) {
  const photo = sharp(source);
  const { width, height } = await photo.metadata();
  const usable = cropWidth ?? width;
  if (usable < width) photo.extract({ left: Math.floor((width - usable) / 2), top: 0, width: usable, height });
  const original = photo.clone();
  const portrait = usable < height;
  const small = !portrait && usable < 470;
  const scale = (portrait ? HEIGHT / height : small ? 1236 / usable : Math.max(WIDTH / usable, HEIGHT / height)) * zoom;
  const w = Math.max(1, Math.round(usable * scale));
  const h = Math.max(1, Math.round(height * scale));
  const left = Math.round((WIDTH - w) * x / 100);
  const top = Math.round((HEIGHT - h) * y / 100);
  photo.resize(w, h, { fit: "fill" });
  if (w > WIDTH || h > HEIGHT) {
    photo.extract({ left: Math.max(0, -left), top: Math.max(0, -top), width: Math.min(WIDTH, w), height: Math.min(HEIGHT, h) });
  }

  // Um cartaz fica inteiro e uma imagem pequena ganha margem em vez de ocupar a tela toda.
  if (w >= WIDTH && h >= HEIGHT) return photo.composite(overlays).png({ compressionLevel: 0 }).toBuffer();
  const [r, g, b] = await original.resize(1, 1, { fit: "fill" }).toColourspace("srgb").removeAlpha().raw().toBuffer();
  const background = { r: Math.round(r * .24 + 6), g: Math.round(g * .24 + 5), b: Math.round(b * .24 + 4) };
  const border = small && Math.min(left, top, WIDTH - left - w, HEIGHT - top - h) >= 2 ? 2 : 0;
  if (border) photo.extend({ left: border, right: border, top: border, bottom: border, background: "#eecfa452" });
  const frame = { input: await photo.png().toBuffer(), left: Math.max(0, left - border), top: Math.max(0, top - border) };
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background } })
    .composite([frame, ...overlays]).png({ compressionLevel: 0 }).toBuffer();
}

function digest(...parts) {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex").slice(0, 12);
}

// O primeiro hash identifica os insumos. O segundo confirma a integridade do par
// antes de reutilizá-lo ou remover uma versão que deixou de ser publicada.
function generatedPairs(dir) {
  const pairs = new Map();
  if (!fs.existsSync(dir)) return pairs;
  const names = new Set(fs.readdirSync(dir, { withFileTypes: true }).filter(f => f.isFile()).map(f => f.name));
  for (const name of names) {
    const match = /^([a-z0-9-]+\.[a-f0-9]{12})\.([a-f0-9]{12})\.jpg$/.exec(name);
    const webp = name.replace(/\.jpg$/, ".webp");
    if (!match || !names.has(webp)) continue;
    const files = [name, webp].map(file => path.join(dir, file));
    if (digest(...files.map(file => fs.readFileSync(file))) === match[2]) pairs.set(match[1], files);
  }
  return pairs;
}

export function essayCovers(root) {
  const dir = path.join(root, DIRECTORY);
  const previous = generatedPairs(dir);
  const files = new Map();
  const recipe = ["essay-covers.mjs", "optimized-pair.mjs"].map(file =>
    fs.readFileSync(new URL(file, import.meta.url), "utf8").replace(/\r\n/g, "\n"));
  let svg, overlays;
  return {
    async prepare(post) {
      if (!post.coverImage) return FALLBACK;
      try {
        svg ??= fs.readFileSync(path.join(root, "assets/images/optimized/rubrica.svg"), "utf8").replace(/\r\n/g, "\n");
        const source = fs.readFileSync(path.resolve(root, "ensaios", post.coverImage));
        const crop = position(post);
        const key = post.slug + "." + digest(...recipe, svg, JSON.stringify([post.coverCropWidth, crop]), source);
        if (previous.has(key)) {
          const [image] = previous.get(key);
          previous.delete(key);
          return DIRECTORY + "/" + path.basename(image);
        }
        overlays ??= await signature(Buffer.from(svg));
        const scene = await compose(source, post.coverCropWidth, crop, overlays);
        const [jpg, webp] = await optimizedPair(scene, WIDTH / 2);
        const base = `${DIRECTORY}/${key}.${digest(jpg.data, webp.data)}`;
        files.set(base + ".jpg", jpg.data);
        files.set(base + ".webp", webp.data);
        return base + ".jpg";
      } catch (cause) {
        throw new Error(`Could not generate share cover for ${post.slug}: ${cause.message}`, { cause });
      }
    },
    write() {
      if (files.size) fs.mkdirSync(dir, { recursive: true });
      for (const [file, data] of files) fs.writeFileSync(path.join(root, file), data);
      for (const pair of previous.values()) for (const file of pair) fs.unlinkSync(file);
    },
  };
}
