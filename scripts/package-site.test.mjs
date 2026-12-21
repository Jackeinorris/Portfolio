import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isPublic, previewPackage, withSitePackage } from "./package-site.mjs";

function fixture(t) {
  const temp = fs.realpathSync(os.tmpdir());
  const root = fs.mkdtempSync(path.join(temp, "portfolio-package-test-"));
  t.after(() => {
    assert.equal(path.dirname(root), temp);
    assert.ok(path.basename(root).startsWith("portfolio-package-test-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const git = (...args) => execFileSync("git", ["-c", "user.name=Teste", "-c", "user.email=teste@example.org",
    "-c", "core.autocrlf=false", ...args], { cwd: root, encoding: "utf8", windowsHide: true }).trim();
  const write = (file, value) => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, value);
  };
  git("init", "--quiet");
  for (const file of ["_headers", "404.html", "about.html", "robots.txt", "sitemap.xml",
    "ensaios/index.html", "ensaios/feed.xml", "ensaios/post.html", "assets/docs/curriculo-j-v-dias.pdf",
    "mapa/index.html", "mapa/entrada.js", "teleprompter/index.html", "teleprompter/privacy.html",
    "assets/images/Carlota.jpg", "css/privado.css", "css/tema novo.css", "docs/BUILD.md", "output/teste.html",
    "worker/index.mjs", "worker/video-files.mjs", "js/pagina.js", "ensaios/posts/ensaio.md"]) write(file, "arquivo\n");
  for (const name of ["lanterna", "fenaquistoscopio", "praxinoscopio", "taumatropio", "zootropio"]) {
    write("mapa/media/videos/" + name + ".mp4", Buffer.from([10, 13, 10, 0, 255]));
  }
  write("wrangler.jsonc", '{"assets":{"directory":"./dist"}, "main":"worker/index.mjs"}');
  write(".assetsignore", "css/privado.css\n");
  write("index.html", '<script src="/js/pagina.js"></script>\n');
  git("add", ".");
  git("commit", "--quiet", "-m", "versão aprovada");
  return { root, git, write, commit: git("rev-parse", "HEAD") };
}

test("a lista de tipos exclui fontes locais, mesmo quando rastreadas", () => {
  for (const file of [".env", ".git/config", "assets/images/Carlota.jpg", "output/estudo.html",
    "docs/teste.html", "ensaios/posts/exemplo.html", "js/.rascunho.js", "css/../rascunho.css",
    "scripts/teste.js", "worker/index.mjs", "assets/images/optimized/original.psd"]) {
    assert.equal(isPublic(file), false, file);
  }
  for (const file of ["googleabc123.html", "assets/fonts/inter-OFL.txt", "css/lab/meu tema.css",
    "js/lab/exemplo.min.js", "assets/images/optimized/og-ensaios/um.ef.02.jpg", "mapa/assets/t.pdf"]) {
    assert.equal(isPublic(file), true, file);
  }
});

test("o pacote do commit é reproduzível e independente da árvore de trabalho e do índice", t => {
  const { root, git, write, commit } = fixture(t);
  const preview = withSitePackage(root, null, pkg => pkg.manifest);
  const first = withSitePackage(root, commit, pkg => pkg.manifest);
  assert.deepEqual(first, { ...preview, commit });
  write("index.html", "edição não aprovada");
  write(".assetsignore", "");
  write("worker/index.mjs", "outro worker");
  write("js/novo.js", "novo");
  git("add", "index.html");
  const before = git("status", "--porcelain");
  let dir;
  withSitePackage(root, commit, pkg => {
    dir = pkg.dir;
    assert.deepEqual(pkg.manifest, first);
    assert.equal(pkg.count, 1);
    assert.equal(fs.readFileSync(path.join(dir, "worker/index.mjs"), "utf8"), "arquivo\n");
    const paths = pkg.manifest.files.map(entry => entry.path);
    assert.ok(paths.includes("css/tema novo.css"));
    assert.ok(paths.includes("_headers"));
    assert.ok(paths.every(f => !["css/privado.css", "js/novo.js", "worker/index.mjs", "wrangler.jsonc"].includes(f)));
    assert.equal(paths.filter(f => f.endsWith(".mp4")).length, 5);
    assert.equal(fs.readFileSync(path.join(pkg.dist, "mapa/media/videos/lanterna.mp4")).length, 5);
  });
  assert.equal(git("status", "--porcelain"), before);
  assert.ok(!fs.existsSync(dir));
  withSitePackage(root, null, pkg => {
    assert.ok(pkg.manifest.files.some(f => f.path === "js/novo.js"));
    assert.ok(pkg.manifest.files.some(f => f.path === "css/privado.css"));
  });
});

test("o pacote interrompe a operação antes do envio quando falta um arquivo", t => {
  const { root, write } = fixture(t);
  const blocked = () => withSitePackage(root, null, () => assert.fail("Não deve enviar"));
  write("index.html", '<img src="/assets/images/Carlota.jpg">');
  assert.throws(blocked, /index\.html.*Carlota\.jpg.*ausente/);
  write(".assetsignore", "mapa/media/videos/lanterna.mp4\n");
  assert.throws(blocked, /Ausentes do pacote: mapa\/media\/videos\/lanterna\.mp4/);
});

test("recusa links simbólicos rastreados, inclusive em checkouts que os materializam como texto", t => {
  const { root, git } = fixture(t);
  const blob = git("rev-parse", "HEAD:js/pagina.js");
  git("update-index", "--add", "--cacheinfo", "120000," + blob + ",js/atalho.js");
  git("commit", "--quiet", "-m", "link simbólico no índice de teste");
  const commit = git("rev-parse", "HEAD");
  assert.throws(() => withSitePackage(root, commit, () => assert.fail("Não deve enviar")), /índice Git: js\/atalho\.js/);
});

test("a prévia popula os cinco objetos só no R2 descartável que serve o Worker", () => {
  const dir = path.resolve("preview-test");
  const dist = path.join(dir, "dist");
  const config = { r2_buckets: [{ binding: "MAPA_VIDEOS", bucket_name: "teste" }] };
  const commands = [];
  previewPackage({ dir, dist, config }, (cwd, args) => {
    assert.equal(cwd, dir);
    assert.ok(args.includes("--local"));
    assert.ok(!args.includes("--remote"));
    assert.equal(args[args.indexOf("--persist-to") + 1], path.join(dir, "preview-state"));
    commands.push(args);
  });
  assert.equal(commands.pop()[0], "dev");
  assert.equal(new Set(commands.map(args => args[3])).size, 5);
  for (const args of commands) {
    assert.deepEqual(args.slice(0, 3), ["r2", "object", "put"]);
    assert.match(args[3], /^teste\/[a-z0-9-]+\.mp4$/);
    assert.equal(args[args.indexOf("--file") + 1], path.join(dist, "mapa/media/videos", path.basename(args[3])));
  }
});

test("o pacote isolado do site inclui as páginas e a configuração do Worker", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  withSitePackage(root, null, ({ manifest, count, dist }) => {
    assert.ok(count > 0);
    for (const file of ["mapa/index.html", "projects/maquina-de-guerra.html", "assets/docs/curriculo-j-v-dias.pdf", "_headers"]) {
      assert.ok(fs.existsSync(path.join(dist, file)), file);
    }
    assert.ok(!fs.existsSync(path.join(dist, "output")));
    assert.ok(!fs.existsSync(path.join(dist, "worker")));
    assert.deepEqual(manifest.runtime.map(f => f.path), ["wrangler.jsonc", "worker/index.mjs", "worker/video-files.mjs"]);
    // Protege também as páginas fora do sitemap, como o redirecionador antigo.
    const hashes = new Map(manifest.files.map(f => ["/" + f.path, f.sha256.slice(0, 10)]));
    for (const file of manifest.files.filter(f => f.path.endsWith(".html"))) {
      const page = fs.readFileSync(path.join(dist, file.path), "utf8");
      for (const [, link] of page.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
        const url = new URL(link.replaceAll("&amp;", "&"), "https://jvdiasfilms.com.br/" + file.path);
        if (url.hostname !== "jvdiasfilms.com.br" || !/^\/(?:js|css)\//.test(url.pathname)) continue;
        assert.equal(url.searchParams.get("v"), hashes.get(decodeURIComponent(url.pathname)), file.path + " " + link);
      }
    }
  });
});
