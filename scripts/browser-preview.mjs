import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { createPreviewServer } from "./serve.mjs";

const executablePath = process.env.CHROME_PATH || [
  ...[process.env.ProgramFiles, process.env["ProgramFiles(x86)"]].filter(Boolean).flatMap(root => [
    path.join(root, "BraveSoftware/Brave-Browser/Application/brave.exe"),
    path.join(root, "Google/Chrome/Application/chrome.exe"),
    path.join(root, "Microsoft/Edge/Application/msedge.exe"),
  ]),
  "/usr/bin/chromium", "/usr/bin/google-chrome",
].find(file => existsSync(file));

// Cada página tem um contexto novo. As rotas bloqueiam a rede externa e desativam o cache.
export async function withBrowserPreview(check) {
  const server = createPreviewServer().listen(0, "127.0.0.1");
  let browser;
  try {
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({ executablePath, headless: true });
    const errors = [];
    async function newPage(options = {}) {
      const page = await browser.newPage({ baseURL: origin, ...options });
      page.setDefaultTimeout(8000);
      page.on("pageerror", error => {
        const report = `${new URL(page.url()).pathname} • ${error.name} • ${error.message}`;
        console.error(report);
        errors.push(report);
      });
      await page.route("**/*", route =>
        route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
      return page;
    }
    await check(newPage);
    assert.deepEqual(errors, []);
  } finally {
    server.close();
    server.closeAllConnections();
    await browser?.close();
  }
}
