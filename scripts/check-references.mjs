import fs from "node:fs";
import path from "node:path";

const SITE = "https://jvdiasfilms.com.br";
const HOSTS = new Set(["jvdiasfilms.com.br", "www.jvdiasfilms.com.br"]);

function route(file) {
  return ("/" + file).replace(/\/index\.html$/, "/").replace(/\.html$/, "");
}

function attributes(text) {
  const attrs = Object.create(null);
  for (const [, name, double, single, bare] of text.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[name.toLowerCase()] = (double ?? single ?? bare).replaceAll("&amp;", "&");
  }
  return attrs;
}

function cssReferences(text, add) {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, double, single, bare] of css.matchAll(/\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)) {
    const url = (double ?? single ?? bare).trim();
    if (!url.startsWith("#")) add("url()", url);
  }
}

// Lê a marcação estática emitida pelo site. Não executa scripts nem consulta serviços externos.
function scanMarkup(text, ids, add) {
  const markup = text.replace(/<!--[\s\S]*?-->/g, "").replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, "$1");
  for (const [, css] of markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) cssReferences(css, add);
  for (const [, tag, raw] of markup.matchAll(/<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'"<>])*)>/gi)) {
    const name = tag.toLowerCase();
    const a = attributes(raw);
    if (a.id) ids.add(a.id);
    if (name === "a" && a.name) ids.add(a.name);
    if (a.style) cssReferences(a.style, add);
    if (name === "link" && /(?:^|\s)canonical(?:$|\s)/i.test(a.rel)) add("canonical", a.href ?? "");
    else if (a.href !== undefined) add("href", a.href);
    for (const key of ["src", "poster", "data-src", "xlink:href"]) {
      if (a[key] !== undefined) add(key, a[key]);
    }
    for (const key of ["srcset", "imagesrcset"]) {
      if (!a[key]) continue;
      // Os descritores 1x, 2x, 640w etc. não fazem parte do caminho. Há vírgulas em data:.
      for (const [, url] of a[key].matchAll(/(?:^|,)\s*(data:\S*[^\s,]|[^\s,]+)/gi)) add(key, url);
    }
    if (name === "meta") {
      const key = (a.property ?? a.name ?? "").toLowerCase();
      if (/^(og:image(?::url|:secure_url)?|twitter:image(?::src)?|og:url)$/.test(key)) add(key, a.content ?? "");
    }
  }
}

// O manifesto, e não o disco do desenvolvedor, decide o que está disponível.
// A comparação exata também detecta diferenças de maiúsculas no Windows.
export function checkReferences(root, files, scan = () => true) {
  const targets = new Map();
  const anchors = new Map();
  const canonical = new Set();
  const refs = [];
  const errors = [];
  for (const file of files) {
    if (file === "_headers" || file === "_redirects") continue;
    targets.set("/" + file, file);
    if (file.endsWith(".html")) {
      const url = route(file);
      targets.set(url, file);
      if (url.endsWith("/") && url !== "/") targets.set(url.slice(0, -1), file);
    }
    if (!scan(file)) continue;
    if (!/\.(html|css|svg)$/.test(file) && !["sitemap.xml", "ensaios/feed.xml"].includes(file)) continue;
    const text = fs.readFileSync(path.join(root, file), "utf8");
    const add = (kind, value) => {
      if (kind === "canonical") {
        if (canonical.has(file)) errors.push(file + " contém mais de um canonical.");
        canonical.add(file);
      }
      refs.push({ file, kind, value: value.trim() });
    };
    if (file.endsWith(".css")) {
      cssReferences(text, add);
    } else if (file === "sitemap.xml") {
      for (const [, loc] of text.matchAll(/<loc>([^<]*)<\/loc>/g)) add("loc", loc);
    } else {
      const ids = new Set();
      anchors.set(file, ids);
      scanMarkup(text, ids, add);
      if (file === "ensaios/feed.xml") {
        for (const [, url] of text.matchAll(/<link>([^<]*)<\/link>/g)) add("link", url);
      }
    }
  }

  let count = 0;
  for (const { file, kind, value } of refs) {
    const report = reason => errors.push(file + " [" + kind + "] " + (value || "(vazio)") + " (" + reason + ")");
    if (!value) {
      report("endereço vazio");
      continue;
    }
    const expected = SITE + route(file);
    if ((kind === "canonical" || kind === "og:url") && value !== expected) {
      report("esperado " + expected);
      continue;
    }
    let pathname, fragment;
    try {
      const url = new URL(value, expected);
      if (!["http:", "https:"].includes(url.protocol) || !HOSTS.has(url.hostname)) {
        if (kind === "loc") report("endereço externo no sitemap");
        continue;
      }
      pathname = decodeURIComponent(url.pathname);
      fragment = decodeURIComponent(url.hash.slice(1).split(":~:")[0]);
    } catch {
      report("endereço inválido");
      continue;
    }
    count++;
    const target = targets.get(pathname);
    if (!target) {
      report("destino ausente no pacote");
    } else if (kind === "loc") {
      if (!canonical.has(target)) report("canonical ausente em " + target);
      else if (value !== SITE + route(target)) report("endereço diferente do canonical");
    } else if (fragment && target !== "mapa/index.html" && anchors.has(target) && !anchors.get(target).has(fragment)) {
      report("âncora ausente em " + target);
    }
  }
  return { errors, count };
}
