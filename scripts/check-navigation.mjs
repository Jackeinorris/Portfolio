import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

async function checkContact(page, activate) {
  const email = page.locator('#contact .contact-email[href^="mailto:"]');
  await email.waitFor();
  await page.waitForFunction(() => {
    const link = document.querySelector("#contact .contact-email");
    const { x, y, width, height } = link.getBoundingClientRect();
    return link.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
  const address = (await email.textContent()).trim();
  assert.equal(await email.getAttribute("href"), "mailto:" + address);
  await activate(page.locator("#contact [data-copy-email]"));
  await expectAction(page, { copy: address });
}

async function portfolio(page, activate, touch) {
  await page.goto("/");
  const project = "/projects/maquina-de-guerra";
  await activate(page.locator(`.work-link[href="${project}"]`));
  await page.waitForURL(project);
  await checkShare(page, activate, touch);
  await activate(page.locator('a[rel="next"]'));
  await page.waitForURL("/projects/versao-brasileira");
  await activate(page.locator('a[rel="prev"]'));
  await page.waitForURL(project);
  await headerLink(page, activate, "/#contact");
  await checkContact(page, activate);
  console.log("Projetos, compartilhamento e contato pela home • OK");

  await headerLink(page, activate, "/about");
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
  await page.goBack();
  await page.waitForURL("/ensaios/");
  assert.equal(await filter.inputValue(), "ilustrado");
  await selected.waitFor();
  console.log("Filtro, prévia, fonte, figuras, compartilhamento e histórico • OK");
}

async function museum(page, activate) {
  await page.goto("/");
  await activate(page.locator("#museu .museum-link"));
  await page.waitForURL(url => url.pathname === "/mapa/");
  await page.locator(".map-node[data-piece]").first().waitFor();
  await activate(page.locator("a.portfolio-return"));
  await page.waitForURL("/#museu");
  await page.waitForFunction(() => {
    const { top, bottom } = document.getElementById("museu").getBoundingClientRect();
    return top < innerHeight && bottom > 0;
  });
  console.log("Entrada no Museu e retorno à seção de origem • OK");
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
      await portfolio(page, activate, touch);
      await essays(page, activate, touch);
      await museum(page, activate);
    } finally {
      await page.close();
    }
  }
});
