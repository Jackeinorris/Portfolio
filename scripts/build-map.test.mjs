import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { VIDEO_FILES } from "../worker/video-files.mjs";
import { importMap } from "./build-map.mjs";

// O CI do portfólio público não precisa do repositório privado do Museu.
function adapter(media, scenario) {
  return `
    export async function inventory() {
      return { version: 1, pieces: ["a", "b"], media: ${JSON.stringify(media)} };
    }
    export async function compile({ thumbnails, archiveImages, returnUrl, head }) {
      const scenario = ${JSON.stringify(scenario)};
      if (scenario === "compiler") throw Error("Falha simulada do compilador");
      const tags = head.map(({ tag, attrs = {}, children = "" }) => {
        const props = Object.entries(attrs).map(([k, v]) => k + '="' + v + '"').join(" ");
        return "<" + tag + " " + props + ">" + (tag === "style" ? children + "</style>" : "");
      });
      const html = '<!doctype html><html><head>' + tags.join("\\n") +
        '<script defer src="/mapa/entrada.js"></script>' +
        '<script type="module" crossorigin src="/mapa/assets/index-ABC.js"></script>' +
        '<link rel="stylesheet" crossorigin href="/mapa/assets/index-ABC.css">' +
        '</head><body><a href="' + returnUrl + '">Voltar ao portfólio</a></body></html>';
      return [
        { fileName: "index.html", type: "asset", source: html },
        { fileName: "assets/index-ABC.js", type: "chunk", isEntry: true,
          code: scenario === "dev" ? "react.jsxDEV()" : "export default " + JSON.stringify({ thumbnails, archiveImages, returnUrl }),
          imports: [], dynamicImports: scenario === "missing" ? ["assets/ausente.js"] : [] },
        { fileName: "assets/index-ABC.css", type: "asset", source: "body { margin: 0 }" },
        ...(scenario === "outside" ? [{ fileName: "../fora.js", type: "asset", source: "erro" }] : []),
      ];
    }
  `;
}

async function fixture(t, scenario = "ok") {
  const temp = fs.realpathSync(os.tmpdir());
  const dir = fs.mkdtempSync(path.join(temp, "portfolio-map-test-"));
  t.after(() => {
    assert.equal(path.dirname(dir), temp);
    assert.ok(path.basename(dir).startsWith("portfolio-map-test-"));
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const root = path.join(dir, "Portfolio");
  const source = path.join(dir, "Projeto Mapa");
  function write(base, name, bytes) {
    const file = path.join(base, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
  }
  const media = [
    { id: "P-001", localPath: "media/people/abc.jpg", thumbnail: 160, archive: 960 },
    ...VIDEO_FILES.map((name, i) => ({
      id: "V-00" + (i + 3), localPath: "media/videos/" + name,
      posterPath: "media/videos/" + name.replace(/\.mp4$/, ".jpg"),
    })),
  ];
  // A imagem existe em ambas as pastas. Só a validação do caminho deve rejeitá-la.
  if (scenario === "traversal") media[0].localPath = "media/people/../abc.jpg";
  const image = await sharp({ create: { width: 1200, height: 600, channels: 3, background: "#163c33" } })
    .jpeg().toBuffer();
  for (const item of media) {
    for (const file of [item.localPath, item.posterPath].filter(Boolean)) {
      const data = file.endsWith(".mp4") ? file : image;
      write(source, "public/" + file, data);
      write(root, "mapa/" + file, data);
    }
  }
  write(source, "scripts/portfolio.mjs", adapter(media, scenario));
  write(source, "public/entrada.js", "// recuperação");
  write(root, "index.html", '<section id="museu"><span data-museum-count>19</span> fichas</section>');
  write(root, "mapa/index.html", '<script type="module" src="/mapa/assets/index-OLD.js"></script>');
  write(root, "mapa/assets/index-OLD.js", "// edição anterior");
  write(root, "mapa/assets/exemplo-local.js", "// fora da saída do Vite");
  write(root, "mapa/entrada.js", "// original");
  write(root, "assets/images/optimized/mapa-abc.jpg", "miniatura anterior");
  write(root, "assets/images/optimized/og-museu-da-ilusao.jpg", image);
  write(root, "assets/images/optimized/outro-projeto.jpg", image);
  return { root, source, media };
}

function snapshot(root) {
  const files = fs.readdirSync(root, { recursive: true });
  return Object.fromEntries(files.filter(file => fs.statSync(path.join(root, file)).isFile())
    .map(file => [file, fs.readFileSync(path.join(root, file))]));
}

test("a importação usa a contagem da origem, prepara as imagens e pode ser repetida", async t => {
  const { root, source } = await fixture(t);
  const read = name => fs.readFileSync(path.join(root, name), "utf8");
  const other = fs.readFileSync(path.join(root, "assets/images/optimized/outro-projeto.jpg"));
  await importMap(root, source);
  const html = read("mapa/index.html");
  assert.match(html, /property="og:description" content="[^"]*2 fichas/);
  assert.match(html, /name="twitter:description" content="[^"]*2 fichas/);
  assert.match(html, /href="\/#museu"/);
  assert.match(read("index.html"), /<span data-museum-count>2<\/span> fichas/);
  assert.equal(read("mapa/assets/exemplo-local.js"), "// fora da saída do Vite");
  assert.equal(read("mapa/entrada.js").trim(), "// recuperação");
  assert.equal(fs.existsSync(path.join(root, "mapa/assets/index-OLD.js")), false);
  const options = JSON.parse(read("mapa/assets/index-ABC.js").slice("export default ".length));
  assert.equal(options.returnUrl, "/#museu");
  const base = "/assets/images/optimized/mapa-abc";
  assert.equal(options.thumbnails["media/people/abc.jpg"], base);
  const archive = base + "-acervo";
  assert.equal(options.archiveImages["P-001"].jpg, archive + ".jpg");
  for (const [url, width] of [[base, 160], [archive, 960]]) {
    for (const extension of [".jpg", ".webp"]) {
      const metadata = await sharp(fs.readFileSync(path.join(root, url + extension))).metadata();
      assert.equal(metadata.width, width);
      assert.equal(metadata.height, width / 2);
    }
  }
  const size = extension => fs.statSync(path.join(root, archive + extension)).size;
  assert.equal(options.archiveImages["P-001"].webp, size(".webp") < size(".jpg") ? archive + ".webp" : undefined);
  assert.deepEqual(fs.readFileSync(path.join(root, "assets/images/optimized/outro-projeto.jpg")), other);
  const first = snapshot(root);
  assert.equal((await importMap(root, source)).changes, 0);
  assert.deepEqual(snapshot(root), first);
});

test("uma falha após a troca da entrada restaura a edição anterior e limpa a área temporária", async t => {
  const { root, source } = await fixture(t);
  const before = snapshot(root);
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === path.join(root, "index.html")) {
      const page = fs.readFileSync(path.join(root, "mapa/index.html"), "utf8");
      assert.match(page, /index-ABC\.js/);
      assert.ok(fs.existsSync(path.join(root, "assets/images/optimized/mapa-abc.webp")));
      throw Error("Falha simulada ao instalar a home");
    }
    return rename(from, to);
  });
  await assert.rejects(importMap(root, source), /Falha simulada ao instalar a home/);
  assert.deepEqual(snapshot(root), before);
  assert.deepEqual(fs.readdirSync(path.join(root, "tmp")), []);
});

test("se até a restauração falhar, preserva o backup e restaura os demais arquivos", async t => {
  const { root, source } = await fixture(t);
  const previous = fs.readFileSync(path.join(root, "mapa/index.html"));
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === path.join(root, "index.html") ||
        (from.includes(path.sep + "anterior" + path.sep) && to === path.join(root, "mapa/index.html"))) {
      throw Error("Arquivo em uso");
    }
    return rename(from, to);
  });
  await assert.rejects(importMap(root, source), /Restauração parcial/);
  const [dir] = fs.readdirSync(path.join(root, "tmp"));
  assert.deepEqual(fs.readFileSync(path.join(root, "tmp", dir, "anterior/mapa/index.html")), previous);
  assert.equal(fs.readFileSync(path.join(root, "mapa/entrada.js"), "utf8"), "// original");
  assert.ok(!fs.existsSync(path.join(root, "assets/images/optimized/mapa-abc.webp")));
});

for (const [scenario, problem, expected] of [
  ["poster", "pôster ausente", /zootropio\.jpg/],
  ["divergent", "imagem divergente", /abc\.jpg/],
  ["corrupt", "imagem corrompida nas duas cópias", /Imagem inválida.*abc\.jpg/],
  ["compiler", "falha na compilação", /Falha simulada/],
  ["dev", "JavaScript de desenvolvimento", /Módulo de desenvolvimento/],
  ["missing", "módulo dinâmico ausente", /ausente\.js/],
  ["outside", "caminho de saída inválido", /fora\.js/],
  ["traversal", "caminho de mídia com segmento pai", /abc\.jpg/],
]) {
  test("preserva todos os arquivos da edição anterior em caso de " + problem, async t => {
    const { root, source, media } = await fixture(t, scenario);
    if (scenario === "poster") fs.unlinkSync(path.join(source, "public/media/videos/zootropio.jpg"));
    if (scenario === "divergent") fs.writeFileSync(path.join(source, "public", media[0].localPath), "outra");
    if (scenario === "corrupt") {
      for (const dir of [path.join(source, "public"), path.join(root, "mapa")]) {
        fs.writeFileSync(path.join(dir, media[0].localPath), "arquivo corrompido");
      }
    }
    const before = snapshot(root);
    await assert.rejects(importMap(root, source), expected);
    assert.deepEqual(snapshot(root), before);
  });
}
