// O desvio depende da largura real do cursor nativo e do quadro renderizado.
import assert from "node:assert/strict";
import { withBrowserPreview } from "./browser-preview.mjs";

async function drag(page, area, label) {
  const input = area.locator("input");
  await input.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = await input.boundingBox();
  const y = Math.round(box.y + box.height / 2);
  const line = area.locator(".blade, .grade-divider");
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
  assert.equal(await input.getAttribute("aria-valuetext"), `${percent}% antes, ${100 - percent}% depois`);
  console.log(`${page.viewportSize().width}px • ${label} • desvio máximo de ${max.toFixed(3)}px`);
  return max;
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
  const page = await newPage({ reducedMotion: "reduce" });
  const offsets = [];
  for (const [width, height] of [[1280, 800], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/projects/maquina-de-guerra", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);
    offsets.push(await drag(page, page.locator(".split"), "abertura"));
    offsets.push(await drag(page, page.locator(".grade-images:has(input)"), "galeria"));
    offsets.push(await checkGallery(page));
  }
  assert.ok(Math.max(...offsets) < 1, "A linha precisa acompanhar o cursor com menos de 1 px de desvio.");
});
