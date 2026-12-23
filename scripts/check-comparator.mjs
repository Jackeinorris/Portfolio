// O desvio depende da largura real do cursor nativo e do quadro renderizado.
import assert from "node:assert/strict";
import { withBrowserPreview } from "./browser-preview.mjs";

async function checkGalleryLink(newPage, width, height) {
  const page = await newPage({
    viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: "reduce",
  });
  await page.goto("/#works");
  const link = page.getByRole("link", { name: "Comparar a cor antes e depois" });
  await link.tap();
  await page.waitForURL("/projects/maquina-de-guerra#comparar-cor");
  await page.locator(".site-header.nav-ready").waitFor();
  // Medir antes de interagir. O arraste do teste de precisão reposiciona o quadro.
  await page.waitForFunction(() => {
    const gallery = document.querySelector(".grade-viewer:target");
    if (!gallery) return false;
    return [".grade-expand", '.grade-scenes [aria-pressed="true"]', "input"].every(selector => {
      const control = gallery.querySelector(selector);
      const { left, top, right, bottom, width, height } = control.getBoundingClientRect();
      return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight &&
        control.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    });
  });
  await page.keyboard.press("Tab");
  await page.locator(".grade-expand:focus").waitFor();
  const range = page.locator(".grade-images input");
  const expand = page.locator(".grade-expand");
  const frame = await range.boundingBox();
  await expand.tap();
  await page.locator(".grade-dialog[open]").waitFor();
  await expand.tap();
  await page.locator(".grade-study > .grade-viewer").waitFor();
  assert.ok(Math.abs((await range.boundingBox()).y - frame.y) < 1, "Fechar deve devolver a cena ao mesmo ponto.");

  // No Chromium, um toque no range pode alterar o valor antes de iniciar a rolagem.
  const client = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const x = frame.x + frame.width * .25;
  const y = frame.y + frame.height * .75;
  const before = await page.evaluate(() => scrollY);
  await touch("touchStart", [{ x, y }]);
  await touch("touchMove", [{ x, y: y - 40 }]);
  await touch("touchMove", [{ x, y: y - 80 }]);
  await touch("touchEnd", []);
  await page.waitForFunction(initial => scrollY > initial, before);
  assert.equal(await range.inputValue(), "50", "Rolar sobre o quadro não deve alterar a divisão.");
  await client.detach();
  await page.goBack();
  await page.waitForURL("/#works");
  await page.waitForFunction(() => {
    const link = document.querySelector('.work-secondary-link[href$="#comparar-cor"]');
    const { left, top, width, height } = link.getBoundingClientRect();
    return link.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  await page.close();
  console.log(`${width} × ${height} • Comparador inteiro, teclado e volta ao cartão • OK`);
}

async function drag(page, area, label, sides) {
  const input = area.locator("input");
  await input.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = await input.boundingBox();
  const y = Math.round(box.y + box.height / 2);
  const line = area.locator(".blade, .grade-divider, .profile-grip");
  let max = 0;
  await page.mouse.move(Math.round(box.x + box.width / 2), y);
  await page.mouse.down();
  try {
    // As frações detectam um retorno ao passo padrão de 1%, mesmo com o cursor fino.
    for (const pct of [3, 9, 17, 30, 32.5, 50, 65, 73.45, 78, 90, 97]) {
      const x = Math.round(box.x + box.width * pct / 100);
      await page.mouse.move(x, y);
      const divider = await line.boundingBox();
      assert.ok(divider, `Linha ausente em ${label}, ${pct}%`);
      max = Math.max(max, Math.abs(divider.x + divider.width / 2 - x));
    }
  } finally {
    await page.mouse.up();
  }
  const percent = Math.round(Number(await input.inputValue()));
  const description = sides
    ? `${sides[0]} ${percent}%, ${sides[1]} ${100 - percent}%`
    : `${percent}% antes, ${100 - percent}% depois`;
  assert.equal(await input.getAttribute("aria-valuetext"), description);
  console.log(`${page.viewportSize().width}px • ${label} • desvio máximo de ${max.toFixed(3)}px`);
  return max;
}

async function checkAbout(page) {
  await page.goto("/about", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready);
  const offsets = [];
  const positions = new Map();
  for (const [name, initial, sides] of [
    ["Cor", 50, ["Antes", "Depois"]],
    ["Enquadramento", 78, ["Linhas de fuga", "Plano"]],
    ["Arte", 50, ["Soldados", "Tabuleiro"]],
  ]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.click();
    const image = page.locator(".profile-image:visible");
    const range = image.getByRole("slider");
    assert.equal(await range.inputValue(), String(initial));
    const frame = await image.boundingBox();
    const divider = await image.locator(".profile-grip").boundingBox();
    const expectedX = frame.x + frame.width * initial / 100;
    assert.ok(Math.abs(divider.x + divider.width / 2 - expectedX) < 0.1,
      `O divisor de ${name} deve abrir em ${initial}% da imagem`);
    for (const [key, value] of [["Home", "0"], ["ArrowRight", "1"], ["End", "100"], ["ArrowLeft", "99"]]) {
      await range.press(key);
      assert.equal(await range.inputValue(), value);
    }
    offsets.push(await drag(page, image, "Sobre • " + name, sides));
    positions.set(button, await range.inputValue());
  }
  for (const [button, value] of positions) {
    await button.click();
    const current = page.locator(".profile-bench").getByRole("slider");
    assert.equal(await current.inputValue(), value, "A troca de técnica deve preservar o divisor");
    // Os arrastes terminam no mesmo ponto. Mover um divisor não pode alterar o seguinte.
    await current.press("Home");
  }
  return Math.max(...offsets);
}

async function checkGallery(page) {
  const gallery = page.locator(".grade-images:has(input)");
  const range = gallery.locator("input");
  const expand = page.locator(".grade-expand");
  const scenes = page.locator(".grade-scenes button");
  const initial = await range.inputValue();
  await scenes.last().click();
  assert.equal(await range.inputValue(), initial);
  await expand.click();
  await page.locator(".grade-dialog[open]").waitFor();
  assert.equal(await range.inputValue(), initial);
  const max = await drag(page, gallery, "ampliada");
  const value = await range.inputValue();
  await page.keyboard.press("Escape");
  await page.locator(".grade-study > .grade-viewer").waitFor();
  assert.ok(await expand.evaluate(el => document.activeElement === el));
  assert.equal(await range.inputValue(), value);
  assert.equal(await scenes.last().getAttribute("aria-pressed"), "true");
  for (const [name, end] of [["Antes", "100"], ["Depois", "0"]]) {
    const choice = gallery.getByRole("button", { name, exact: true });
    await choice.click();
    assert.equal(await range.inputValue(), end);
    assert.ok(await gallery.locator(".grade-divider").isHidden());
    await choice.click();
    assert.equal(await range.inputValue(), "50");
  }
  for (const [key, expected] of [["ArrowLeft", "49"], ["ArrowRight", "50"], ["Home", "0"], ["End", "100"]]) {
    await range.press(key);
    assert.equal(await range.inputValue(), expected);
  }
  return max;
}

await withBrowserPreview(async newPage => {
  for (const [width, height] of [[360, 640], [390, 844], [844, 390]]) {
    await checkGalleryLink(newPage, width, height);
  }
  const page = await newPage({ reducedMotion: "reduce" });
  const offsets = [];
  await page.setViewportSize({ width: 1024, height: 768 });
  offsets.push(await checkAbout(page));
  for (const [width, height] of [[1280, 800], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/projects/maquina-de-guerra", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);
    offsets.push(await drag(page, page.locator(".split"), "abertura"));
    offsets.push(await drag(page, page.locator(".grade-images:has(input)"), "galeria"));
    offsets.push(await checkGallery(page));
    offsets.push(await checkAbout(page));
  }
  assert.ok(Math.max(...offsets) < 1, "A linha precisa acompanhar o cursor com menos de 1 px de desvio.");
});
