import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { withBrowserPreview } from "./browser-preview.mjs";

// O site só pode enviar dados ao registro desta página de teste.
function captureActions() {
  window.actions = [];
  Object.defineProperties(navigator, {
    clipboard: { value: { writeText: async text => window.actions.push({ copy: text }) } },
    canShare: { value: () => true },
    share: { value: async data => window.actions.push({ share: data }) },
  });
}

async function expectAction(page, expected) {
  // O toque pode terminar antes de o navegador entregar o evento de clique.
  await page.waitForFunction(() => window.actions.length > 0);
  assert.deepEqual(await page.evaluate(() => window.actions), [expected]);
}

async function checkShare(page, activate, touch) {
  const url = "https://jvdiasfilms.com.br" + new URL(page.url()).pathname;
  await activate(page.locator("#compartilhar [data-share]"));
  await expectAction(page, touch ? { share: { url } } : { copy: url });
  if (!touch) assert.equal(await page.locator("[data-share-status]").textContent(), "Link copiado");
}

async function headerLink(page, activate, path) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await activate(page.locator(`.site-header.nav-ready:not(.nav-folded) a[href="${path}"]:visible`));
  await page.waitForURL(path);
}

// A folha externa pode chegar depois de o navegador decidir se anima a entrada.
async function enterAbout(page, activate, expectMotion) {
  let delayed = false;
  await page.route(/\/css\/styles\.css(?:\?|$)/, async route => {
    await wait(140);
    delayed = true;
    return route.fallback();
  }, { times: 1 });
  await headerLink(page, activate, "/about");
  assert.ok(delayed, "O teste deve atrasar a folha de estilos do Sobre.");
  await page.waitForFunction(() => typeof window.aboutTransition === "boolean");
  assert.equal(await page.evaluate(() => window.aboutTransition), expectMotion, "Transição de entrada do Sobre");
}

async function checkContact(page, activate) {
  const area = page.locator("#contact");
  await area.waitFor();
  // Verifique a chegada antes que click() ou tap() role a página até o botão.
  await page.waitForFunction(() => {
    const area = document.getElementById("contact");
    return ['a[href^="mailto:"]', "[data-copy-email]"].every(target => {
      const action = area.querySelector(target);
      const { x, y, width, height } = action.getBoundingClientRect();
      return action.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  });
  const address = (await area.locator(".contact-email").textContent()).trim();
  assert.equal(await area.locator('a[href^="mailto:"]').getAttribute("href"), "mailto:" + address);
  await activate(area.locator("[data-copy-email]"));
  await expectAction(page, { copy: address });
}

async function checkHeaderContact(page, activate, touch) {
  const trigger = page.locator('.site-header.nav-ready a[href="#contact"]:visible');
  await trigger.waitFor();
  await page.evaluate(() => window.scrollTo({ top: innerHeight, behavior: "instant" }));
  const url = page.url();
  assert.ok(await page.evaluate(() => scrollY > 0), "O atalho deve funcionar no meio do projeto.");
  // Clique no ponto visível da barra fixa sem o ajuste automático de rolagem do Playwright.
  const { x, y, width, height } = await trigger.boundingBox();
  if (touch) await page.touchscreen.tap(x + width / 2, y + height / 2);
  else await page.mouse.click(x + width / 2, y + height / 2);
  await page.waitForURL(url + "#contact");
  await checkContact(page, activate);
  await page.goBack();
  await page.waitForURL(url);
}

async function checkResumeLinks(page, activate) {
  for (const section of ["works", "perfil"]) {
    await page.goto("/#" + section);
    const link = page.locator("#" + section).getByRole("link", { name: /experiência e currículo/i });
    assert.equal(await link.getAttribute("href"), "/about#curriculo");
    await activate(link);
    await page.waitForURL("/about#curriculo");
    await page.locator(".site-header.nav-ready").waitFor();
    // Verifique antes de clicar. O navegador de teste rolaria até um botão fora da tela.
    await page.waitForFunction(() => {
      const button = document.querySelector("#curriculo:target[download]");
      if (!button) return false;
      const { x, y, width, height } = button.getBoundingClientRect();
      return y >= 0 && y + height <= innerHeight &&
        button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  }
  console.log("Atalhos da home e chegada ao botão de baixar currículo no Sobre • OK");
}

async function portfolio(page, activate, touch) {
  await page.goto("/");
  await activate(page.locator('.hero-action[href="#contact"]'));
  await page.waitForURL("/#contact");
  await checkContact(page, activate);
  const photos = page.locator("#contact .montage img");
  assert.equal(await photos.count(), 3);
  await photos.evaluateAll(images => Promise.all(images.map(img => img.decode())));
  console.log("Contato pela abertura e montagem da home • OK");

  const project = "/projects/maquina-de-guerra";
  await activate(page.locator(`.work-link[href="${project}"]`));
  await page.waitForURL(project);
  await checkShare(page, activate, touch);
  await activate(page.locator('a[rel="next"]'));
  await page.waitForURL("/projects/versao-brasileira");
  await activate(page.locator('a[rel="prev"]'));
  await page.waitForURL(project);
  await checkHeaderContact(page, activate, touch);
  console.log("Projetos, compartilhamento, contato pelo cabeçalho e retorno ao projeto • OK");

  await enterAbout(page, activate, false);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    activate(page.locator(".profile-download")),
  ]);
  assert.match(download.suggestedFilename(), /\.pdf$/i);
  const pdf = await readFile(await download.path());
  assert.equal(pdf.toString("ascii", 0, 5), "%PDF-");
  assert.ok(pdf.equals(await readFile(new URL("../assets/docs/curriculo-j-v-dias.pdf", import.meta.url))),
    "O download deve entregar o currículo completo.");
  await activate(page.locator('.profile-actions a[href="#contact"]'));
  await page.waitForURL("/about#contact");
  await checkContact(page, activate);
  console.log("Currículo e contato no Sobre • OK");
}

async function figures(page, activate, touch) {
  const origin = page.locator(".ensaio-figure [data-zoom]").first();
  await activate(origin);
  const dialog = page.locator("#ampliar[open]");
  const image = dialog.locator(".canvas img");
  await image.evaluate(img => img.decode());
  const first = await image.getAttribute("src");
  const width = await image.evaluate(img => img.clientWidth);
  await activate(dialog.locator("[data-plus]"));
  await dialog.locator("[data-minus]:enabled").waitFor();
  await page.waitForFunction(initial =>
    document.querySelector("#ampliar .canvas img").clientWidth > initial, width);
  await activate(dialog.locator("[data-next]"));
  await dialog.locator("[data-prev]:enabled").waitFor();
  await image.evaluate(img => img.decode());
  assert.notEqual(await image.getAttribute("src"), first);
  if (touch) await activate(dialog.locator("[data-close]"));
  else await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.locator(".ensaio-figure [data-zoom]:focus").waitFor();
  assert.ok(await origin.evaluate(el => el === document.activeElement));
}

async function essays(page, activate, touch) {
  await headerLink(page, activate, "/ensaios/");
  const filter = page.locator("#arquivo [data-filter]");
  await filter.selectOption("ilustrado");
  const rows = page.locator("#arquivo li[data-entry]:not([hidden])");
  const entries = await rows.evaluateAll(items => items.map(({ dataset }) => ({
    slug: dataset.slug, stills: Number(dataset.stills),
  })));
  assert.ok(entries.every(entry => entry.stills > 0), "Filtro de ensaios ilustrados");
  // Evita fixar o ensaio da semana. Prefere uma linha diferente do destaque inicial.
  const entry = entries.findLast(item => item.stills >= 2);
  assert.ok(entry, "A troca de figura requer um ensaio com pelo menos duas imagens.");
  const row = rows.and(page.locator(`[data-slug="${entry.slug}"]`));
  const wide = await page.evaluate(() => matchMedia("(min-width: 64em)").matches);
  const state = wide ? "aria-pressed" : "aria-expanded";
  const selected = row.locator(`.preview[${state}="true"]`);
  await activate(row.locator(".preview"));
  await selected.waitFor();
  await activate(wide ? page.locator("#destaque a.feature") : row.locator(".inline a"));
  await page.waitForURL("/ensaios/" + entry.slug);
  await page.locator(".site-header.nav-ready").waitFor();
  const before = await page.locator("#texto p").first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  await activate(page.locator('[data-font="1"]'));
  await page.waitForFunction(initial =>
    parseFloat(getComputedStyle(document.querySelector("#texto p")).fontSize) > initial, before);
  await figures(page, activate, touch);
  await checkShare(page, activate, touch);
  // O ajuste de fonte muda a posição de Contato na barra compacta do ensaio.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const contact = page.locator('.site-header:not(.nav-folded) a[href="#contact"]:visible');
  if (touch) await contact.tap();
  else await contact.press("Enter");
  await page.waitForURL("/ensaios/" + entry.slug + "#contact");
  await page.locator("#contact:focus").waitFor();
  if (!touch) {
    await page.keyboard.press("Tab");
    await page.locator('#contact a[href^="mailto:"]:focus').waitFor();
  }
  await page.goBack();
  await page.waitForURL("/ensaios/" + entry.slug);
  await page.goBack();
  await page.waitForURL("/ensaios/");
  assert.equal(await filter.inputValue(), "ilustrado");
  await selected.waitFor();
  console.log("Filtro, prévia, fonte, figuras, compartilhamento e histórico • OK");
}

async function museum(page, activate) {
  await page.goto("/");
  const count = Number(await page.locator("#museu [data-museum-count]").textContent());
  assert.ok(Number.isInteger(count) && count > 0);
  await activate(page.locator("#museu .museum-link"));
  await page.waitForURL(url => url.pathname === "/mapa/");
  const pieces = page.locator(".map-node[data-piece]");
  await pieces.first().waitFor();
  assert.equal(await pieces.count(), count, "Contagem de fichas na home");
  for (const key of ['property="og:description"', 'name="twitter:description"']) {
    const description = await page.locator(`meta[${key}]`).getAttribute("content");
    assert.ok(description.includes(count + " fichas"), key);
  }
  // Uma recarga deve abrir a ficha sem depender de uma escolha na sessão anterior.
  await page.goto("/mapa/#mapa/taumatropio");
  await page.reload();
  await page.getByRole("heading", { name: "Taumatrópio", exact: true }).first().waitFor();
  assert.equal(await page.locator("a.portfolio-return").count(), 0);
  await activate(page.locator("button.back-to-map"));
  await page.waitForURL("/mapa/#mapa");
  await pieces.first().waitFor();
  await activate(page.locator("a.portfolio-return"));
  await page.waitForURL("/#museu");
  await page.waitForFunction(() => {
    const { top, bottom } = document.getElementById("museu").getBoundingClientRect();
    return top < innerHeight && bottom > 0;
  });
  console.log("Museu, contagem, ficha por link direto e retorno à seção de origem • OK");
}

await withBrowserPreview(async newPage => {
  for (const [width, height, touch] of [[360, 800, true], [768, 1024, true], [1280, 800, false]]) {
    console.log(`${width} × ${height} • ${touch ? "toque emulado" : "mouse e teclado"}`);
    const page = await newPage({
      viewport: { width, height }, isMobile: touch, hasTouch: touch, reducedMotion: "reduce",
    });
    const activate = locator => touch ? locator.tap() : locator.click();
    try {
      await page.addInitScript(captureActions);
      await page.addInitScript(() => {
        if (location.pathname !== "/about") return;
        addEventListener("pagereveal", async ({ viewTransition }) => {
          if (viewTransition) {
            await viewTransition.ready;
            await viewTransition.finished;
          }
          window.aboutTransition = !!viewTransition;
        }, { once: true });
      });
      await checkResumeLinks(page, activate);
      await portfolio(page, activate, touch);
      await essays(page, activate, touch);
      await museum(page, activate);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/");
      await enterAbout(page, activate, true);
      console.log("Entrada no Sobre com CSS atrasado, com e sem movimento reduzido • OK");
    } finally {
      await page.close();
    }
  }
});
