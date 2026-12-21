import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { withBrowserPreview } from "./browser-preview.mjs";

// Atrasos em ms para reproduzir o carregamento em ordens diferentes.
const delays = [[0, 0], [380, 0], [0, 360], [320, 600], [590, 320]];
const pages = [
  { path: "/about", selector: ".profile-selector", widths: [360, 1280] },
  { path: "/projects/ana-maria-friboi", selector: ".steps", widths: [360, 960, 1280] },
];

function observeShifts() {
  // O CLS é o maior grupo de deslocamentos, com até 5 s e pausas menores que 1 s.
  let start = -Infinity, previous = -Infinity, score = 0;
  window.openingCLS = 0;
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue;
      const now = entry.startTime;
      if (now - previous >= 1000 || now - start >= 5000) {
        start = now;
        score = 0;
      }
      previous = now;
      score += entry.value;
      window.openingCLS = Math.max(window.openingCLS, score);
    }
  }).observe({ type: "layout-shift", buffered: true });
}

async function measure(newPage, target, width, [controls, fonts]) {
  const page = await newPage({ viewport: { width, height: 800 }, isMobile: width === 360 });
  try {
    await page.addInitScript(observeShifts);
    await page.route(/\/(?:assets\/fonts\/.+\.woff2|js\/(?:about|ana-maria-braga)\.js)(?:\?|$)/, async route => {
      await wait(route.request().resourceType() === "font" ? fonts : controls);
      return route.fallback();
    });
    await page.goto(target.path);
    await page.locator(target.selector + ":not([inert])").waitFor();
    return await page.evaluate(async () => {
      if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift")) throw Error("CLS indisponível.");
      await document.fonts.ready;
      if (!document.fonts.check("400 16px Inter") || !document.fonts.check('500 48px "Cormorant Garamond"')) {
        throw Error("Fontes da abertura indisponíveis.");
      }
      // Inclui a composição das fontes e a entrega do observador no quadro seguinte.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return window.openingCLS;
    });
  } finally {
    await page.close();
  }
}

await withBrowserPreview(async newPage => {
  for (const target of pages) {
    for (const width of target.widths) {
      const scores = [];
      for (const delay of delays) scores.push(await measure(newPage, target, width, delay));
      console.log(target.path, width + "px", scores.map(s => s.toFixed(4)).join(" • "));
      assert.ok(Math.max(...scores) <= 0.1, `CLS acima de 0,1 em ${target.path}, ${width}px`);
    }
  }
});
