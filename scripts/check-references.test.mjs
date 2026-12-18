import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkReferences } from "./check-references.mjs";

function check(t, files, excluded = []) {
  const tmp = path.resolve(os.tmpdir());
  const root = fs.mkdtempSync(path.join(tmp, "portfolio-links-"));
  t.after(() => {
    assert.equal(path.dirname(root), tmp);
    assert.ok(path.basename(root).startsWith("portfolio-links-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return checkReferences(root, Object.keys(files).filter(file => !excluded.includes(file)));
}

test("confere rotas limpas, âncoras e downloads do manifesto sem acessar sites externos", t => {
  const result = check(t, {
    "index.html": [
      '<a href="/about#forma%C3%A7%C3%A3o">Sobre</a>',
      '<a href="https://www.jvdiasfilms.com.br/ensaios">Ler</a>',
      '<a href="/mapa/#mapa/taumatropio">Museu</a>',
      '<a href="mailto:contato@example.org">Contato</a>',
      '<a href="https://example.org/foto.jpg"></a>',
      '<script>const modelo = \'<img src="modelo.jpg">\';</script>',
      '<!-- <a href="/removido"> -->',
      '<div id="contact"></div>',
    ].join("\n"),
    "about.html": '<h1 id="formação"></h1><a download href="docs/CV%20novo.pdf?v=123#page=1"></a>',
    "docs/CV novo.pdf": "",
    "mapa/index.html": '<a href="/#contact"></a>',
    "ensaios/index.html": '<a href="post.html?slug=teste"></a>',
    "ensaios/post.html": '<script src="../js/post-redirect.js?v=abc"></script>',
    "js/post-redirect.js": "",
  });
  assert.deepEqual(result, { errors: [], count: 7 });
});

test("um original presente no disco, nomes com outra caixa e arquivos de configuração ficam fora", t => {
  const { errors } = check(t, {
    "_headers": "",
    "assets/Carlota.jpg": "",
    "assets/cartaz.jpg": "",
    "ensaios/texto.html": [
      '<img src="../assets/Carlota.jpg">',
      '<source srcset="../assets/cartaz.jpg 1x, ../assets/Cartaz.jpg 2x">',
      '<a href="/_headers"></a>',
      '<video poster="/poster.jpg" data-src="/filme.mp4"></video>',
      '<a href="/arquivo%zz.pdf" download></a>',
    ].join("\n"),
  }, ["assets/Carlota.jpg"]);
  assert.equal(errors.length, 6);
  for (const target of ["Carlota.jpg", "Cartaz.jpg", "_headers", "poster.jpg", "filme.mp4", "arquivo%zz.pdf"]) {
    assert.ok(errors.some(message => message.includes("ensaios/texto.html") && message.includes(target)), target);
  }
});

test("confere âncoras entre páginas e no próprio documento, inclusive símbolos SVG", t => {
  const { errors } = check(t, {
    "index.html": '<a href="/about?x=2#sumiu"></a><a href="#local"></a><use href="logo.svg#marca"/>',
    "about.html": '<a id="outro"></a><use href="/logo.svg?v=1#assinatura"/>',
    "logo.svg": '<svg><symbol id="marca"/></svg>',
  });
  assert.equal(errors.length, 3);
  assert.match(errors[0], /index.html.*#sumiu.*about\.html/);
  assert.match(errors[1], /#local.*index\.html/);
  assert.match(errors[2], /about.html.*#assinatura.*logo\.svg/);
});

test("resolve CSS no diretório da folha, estilos locais, imagens sociais e candidatos de srcset", t => {
  const { errors, count } = check(t, {
    "index.html": [
      '<link rel="stylesheet" href="css/site.css?v=abc">',
      '<meta content="https://jvdiasfilms.com.br/faltou.jpg" property="og:image">',
      '<meta name="twitter:image" content="https://jvdiasfilms.com.br/thumb.jpg">',
      '<meta name="twitter:image:alt" content="Texto alternativo">',
      '<img srcset="data:image/png;base64,AA== 1x, img.png 2x,grande.png 3x">',
      '<style>.hero { background: url(/fundo.jpg) }</style>',
      '<div style="background-image:url(img.png)"></div>',
    ].join("\n"),
    "img.png": "",
    "css/site.css": [
      '/* url(removida.jpg) */ .foto{background:url("../img.png")}',
      '.icone{background:url("data:image/svg+xml,%3Csvg%3E")}',
      '@font-face { src: url(../fonte.woff2) }',
    ].join("\n"),
  });
  assert.equal(count, 9);
  assert.equal(errors.length, 5);
  for (const target of ["faltou.jpg", "thumb.jpg", "grande.png", "fundo.jpg", "fonte.woff2"]) {
    assert.ok(errors.some(message => message.includes(target)), target);
  }
});

test("cada rota do sitemap exige um único canonical absoluto e a URL limpa", t => {
  const host = "https://jvdiasfilms.com.br";
  const canonical = route => '<link rel="canonical" href="' + host + route + '">';
  const { errors } = check(t, {
    "index.html": canonical("/"),
    "about.html": canonical("/about") + canonical("/about"),
    "ensaios/index.html": canonical("/ensaios/"),
    "ensaios/ausente.html": "",
    "ensaios/incorreto.html": canonical("/about"),
    "ensaios/feed.xml": "<rss><channel><item><link>" + host + "/ensaios/antigo</link></item></channel></rss>",
    "sitemap.xml": ["/", "/ensaios/", "/about", "/ensaios/ausente", "/ensaios/incorreto", "/removido", "/ensaios/index.html"]
      .map(route => "<url><loc>" + host + route + "</loc></url>").join("\n"),
  });
  assert.equal(errors.length, 6);
  assert.match(errors.join("\n"), /about\.html.*mais de um canonical/);
  assert.match(errors.join("\n"), /sitemap\.xml.*canonical ausente em ensaios\/ausente\.html/);
  assert.match(errors.join("\n"), /incorreto\.html.*esperado.*\/ensaios\/incorreto/);
  assert.match(errors.join("\n"), /sitemap\.xml.*\/removido.*ausente/);
  assert.match(errors.join("\n"), /sitemap\.xml.*\/ensaios\/index\.html.*diferente/);
  assert.match(errors.join("\n"), /feed\.xml.*\/ensaios\/antigo.*ausente/);
});
