import assert from "node:assert/strict";
import { withBrowserPreview } from "./browser-preview.mjs";

const trailer = "https://vimeo.com/1182320649";
const clip = "https://www.youtube.com/watch?v=k4YuSKW42PY";
const film = "https://www.youtube.com/watch?v=f0KqoQbFCDo";
const demo = "https://vimeo.com/1182458238";
const short = "https://vimeo.com/1182281611";
// Os endereços seguem a ordem dos gatilhos, inclusive quando compartilham um diálogo.
const pages = [
  ["/", [trailer]],
  ["/projects/maquina-de-guerra", [clip]],
  ["/projects/versao-brasileira", [film, trailer, trailer]],
  ["/projects/vr-zen-garden", [demo, demo]],
  ["/projects/coelho-vermelho", [short]],
  ["/projects/ana-maria-braga", ["https://vimeo.com/1182454168"], "[data-gallery]"],
  ["/projects/ana-maria-friboi", ["https://vimeo.com/1182456988"], "[data-gallery]"],
  ["/projects/breach-the-abyss", ["https://vimeo.com/1182460343"], "button[data-photo]"],
];

async function checkFrame(frame, href, requests) {
  await frame.waitFor();
  await frame.contentFrame().locator("#offline").waitFor();
  const src = new URL(await frame.getAttribute("src"));
  assert.deepEqual(requests.splice(0), [src.href], "Uma única requisição por vídeo");
  const link = new URL(href);
  const vimeo = link.hostname === "vimeo.com";
  const expected = vimeo ? "https://player.vimeo.com/video" + link.pathname
    : "https://www.youtube-nocookie.com/embed/" + link.searchParams.get("v");
  assert.equal(src.origin + src.pathname, expected);
  assert.equal(src.searchParams.get("autoplay"), "1");
  assert.equal(src.searchParams.get(vimeo ? "dnt" : "rel"), vimeo ? "1" : "0");
  assert.ok((await frame.getAttribute("title"))?.trim());
  assert.equal(await frame.getAttribute("referrerpolicy"), "strict-origin-when-cross-origin");
  assert.ok(await frame.evaluate(el => el.allowFullscreen));
}

async function checkDialogs(page, touch, requests, path, links, gallery) {
  await page.goto(path);
  assert.equal(await page.locator("iframe").count(), 0, path);
  const triggers = page.locator("a[data-video]");
  assert.equal(await triggers.count(), links.length, path);
  const dialog = page.locator("dialog[open]");
  for (const [i, href] of links.entries()) {
    const trigger = triggers.nth(i);
    assert.equal(await trigger.getAttribute("href"), path === "/" ? "/projects/versao-brasileira#trailer-3d" : href);
    assert.equal(await trigger.getAttribute("aria-haspopup"), "dialog");
    assert.deepEqual(requests, [], path + " carregou o provedor antes do clique");
    if (touch) await trigger.tap();
    else if (i === 0) await trigger.press("Enter");
    else await trigger.click();
    await checkFrame(dialog.locator("iframe"), href, requests);
    assert.equal(await dialog.locator('a[target="_blank"]').getAttribute("href"), href);
    if (path === "/projects/versao-brasileira") {
      const title = i === 0 ? "Versão Brasileira" : "Trailer 3D de Versão Brasileira";
      assert.equal(await dialog.locator("#now").textContent(), title);
      assert.equal(await dialog.locator("iframe").getAttribute("title"), title);
      assert.equal(await dialog.locator(".external span").textContent(), i === 0 ? "Abrir no YouTube" : "Abrir no Vimeo");
    }
    const close = dialog.locator("button[autofocus]");
    assert.ok(await close.evaluate(el => el === document.activeElement));
    if (touch) await close.tap();
    else if (i === 1) await page.mouse.click(1, 1);
    else await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.locator("dialog iframe").waitFor({ state: "detached" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement), "Retorno do foco em " + path);
  }
  if (gallery) {
    const opener = page.locator(gallery).first();
    await opener.click();
    await dialog.locator("img:visible").first().waitFor();
    await dialog.locator("[data-close]").click();
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(requests, [], "A galeria não deve abrir o vídeo");
  }
}

async function checkInline(page, touch, requests) {
  // Cada capa da home corresponde ao filme principal da página do projeto.
  const works = page.locator(".work-media[data-vimeo], .work-media[data-youtube]");
  const links = pages.slice(1).map(([, videos]) => videos[0]);
  assert.equal(await works.count(), links.length);
  for (const [index, href] of links.entries()) {
    const media = works.nth(index);
    const play = media.locator(".play-btn");
    await play.scrollIntoViewIfNeeded();
    assert.deepEqual(requests, []);
    if (touch) await play.tap();
    else await play.press("Space");
    const frame = media.locator("iframe");
    await checkFrame(frame, href, requests);
    assert.ok(await frame.evaluate(el => el === document.activeElement));
    assert.ok(await frame.evaluate(el => !el.closest(".archive") || !!el.closest(".work--playing")));
  }
}

// Fechar o curta antes de o MP4 do estudo chegar não deve iniciar o trecho
// em segundo plano nem descartar a posição que o visitante escolheu.
async function checkSlowClip(page, requests) {
  for (const seek of [false, true]) {
    const gate = Promise.withResolvers();
    await page.route("**/coelho-rosto.mp4", async route => {
      await gate.promise;
      await route.continue();
    }, { times: 1 });
    try {
      await page.goto("/projects/coelho-vermelho");
      const loading = page.waitForRequest("**/coelho-rosto.mp4");
      if (seek) await page.locator(".transport input").press("End");
      else await page.locator("[data-play]").click();
      await loading;
      await page.locator("a[data-video]").click();
      await checkFrame(page.locator("#filme iframe"), short, requests);
      await page.keyboard.press("Escape");
      await page.locator("#filme iframe").waitFor({ state: "detached" });
    } finally {
      gate.resolve();
    }
    await page.waitForFunction(() => {
      const video = document.querySelector(".photogram video");
      return video.readyState >= 2 && !video.seeking;
    });
    const state = await page.locator(".photogram video").evaluate(v => [v.paused, Math.round(v.currentTime * 25)]);
    assert.deepEqual(state, [true, seek ? 91 : 0]);
  }
}

await withBrowserPreview(async newPage => {
  for (const touch of [false, true]) {
    const viewport = { width: touch ? 360 : 1280, height: 800 };
    const page = await newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
    const requests = [];
    try {
      // Simula o documento do provedor. O servidor de teste bloqueia o restante da rede externa.
      await page.route(/^https:\/\/(?:[\w-]+\.)?(?:vimeo|youtube|youtube-nocookie)\.com\//, route => {
        requests.push(route.request().url());
        return route.fulfill({ contentType: "text/html", body: '<p id="offline">Vídeo de teste</p>' });
      });
      for (const [path, links, gallery] of pages) {
        await checkDialogs(page, touch, requests, path, links, gallery);
        if (path === "/") await checkInline(page, touch, requests);
      }
      if (!touch) await checkSlowClip(page, requests);
      await page.goto("/projects/aprendi-vivendo");
      await page.locator('.album [data-shift="1"]').click();
      await page.locator(".enlarge").click();
      const print = page.locator("#viewer[open] .large-print img");
      await print.waitFor();
      const before = await print.getAttribute("src");
      await page.keyboard.press("ArrowRight");
      assert.notEqual(await print.getAttribute("src"), before);
      await page.keyboard.press("Escape");
      await page.locator("#viewer").waitFor({ state: "hidden" });
      console.log(viewport.width + "px • Vídeos da home, sete projetos, foco e galerias • OK");
    } finally {
      await page.close();
    }
  }
});
