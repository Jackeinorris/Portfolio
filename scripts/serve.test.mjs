import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createPreviewServer } from "./serve.mjs";

const videoUrl = "/mapa/media/videos/taumatropio.mp4";
const video = Buffer.alloc(132000).map((_, i) => i % 251);

async function preview(t) {
  const temp = await fs.realpath(os.tmpdir());
  const root = await fs.mkdtemp(path.join(temp, "portfolio-serve-test-"));
  const server = createPreviewServer(root);
  t.after(async () => {
    if (server.listening) {
      const closed = once(server, "close");
      server.close();
      server.closeAllConnections();
      await closed;
    }
    assert.equal(path.dirname(root), temp);
    assert.ok(path.basename(root).startsWith("portfolio-serve-test-"));
    await fs.rm(root, { recursive: true, force: true, maxRetries: 3 });
  });
  async function write(file, contents) {
    const target = path.join(root, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, contents);
  }
  await write(videoUrl, video);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  const request = (file, headers = {}, method = "GET") => fetch(url + file, { headers, method });
  return { root, request, write };
}

test("prévia mantém rotas sem extensão, índices, estudos locais e a página 404", async t => {
  const { request, write } = await preview(t);
  await write("about.html", "Sobre");
  await write("ensaios/index.html", "Ensaios");
  await write("output/estudo local/index.html", "Prévia");
  await write("404.html", "Página ausente");
  for (const [url, status, text] of [
    ["/about?teste=1", 200, "Sobre"], ["/ensaios/", 200, "Ensaios"],
    ["/output/estudo%20local/", 200, "Prévia"], ["/mapa/media/videos/ausente.mp4", 404, "Página ausente"],
  ]) {
    const r = await request(url, { range: "bytes=0-1" });
    assert.equal(r.status, status, url);
    assert.equal(r.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(r.headers.get("content-length"), String(Buffer.byteLength(text)));
    assert.equal(await r.text(), text);
  }
  assert.equal((await request("/%zz")).status, 400);
  assert.equal((await request("/..%2Ffora")).status, 403);
  assert.equal((await request("/about", {}, "POST")).status, 405);
});

test("prévia entrega todo o MP4 ou abre o fluxo apenas nos bytes solicitados", async t => {
  const { root, request } = await preview(t);
  const file = await fs.open(path.join(root, videoUrl));
  const streams = t.mock.method(Object.getPrototypeOf(file), "createReadStream");
  await file.close();
  const full = await request(videoUrl);
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("content-type"), "video/mp4");
  assert.equal(full.headers.get("accept-ranges"), "bytes");
  assert.equal(full.headers.get("cache-control"), "no-cache");
  assert.deepEqual(Buffer.from(await full.arrayBuffer()), video);
  for (const [range, start, end] of [
    ["bytes=0-1", 0, 1], ["bytes=70000-70255", 70000, 70255],
    ["bytes=-10", video.length - 10, video.length - 1],
  ]) {
    const r = await request(videoUrl, { range });
    assert.equal(r.status, 206);
    assert.equal(r.headers.get("content-range"), `bytes ${start}-${end}/${video.length}`);
    assert.equal(r.headers.get("content-length"), String(end - start + 1));
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), video.subarray(start, end + 1));
    assert.deepEqual(streams.mock.calls.at(-1).arguments[0], { start, end });
  }
});

test("prévia evita ler o corpo em HEAD, 304 e 416 e respeita If-Range se o arquivo mudar", async t => {
  const { request, write } = await preview(t);
  const open = t.mock.method(fs, "open");
  const head = await request(videoUrl, { range: "bytes=0-1" }, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-length"), String(video.length));
  assert.equal(await head.text(), "");
  assert.equal(open.mock.callCount(), 0);
  const etag = head.headers.get("etag");
  assert.ok(etag);
  const validated = await request(videoUrl, { "if-none-match": etag });
  assert.equal(validated.status, 304);
  assert.equal(await validated.text(), "");
  const invalid = await request(videoUrl, { range: `bytes=${video.length}-` });
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get("content-range"), `bytes */${video.length}`);
  assert.equal(await invalid.text(), "");
  const headers = { range: "bytes=0-1", "if-range": etag };
  const part = await request(videoUrl, headers);
  assert.equal(part.status, 206);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), video.subarray(0, 2));
  await write(videoUrl, "novo vídeo");
  const changed = await request(videoUrl, headers);
  assert.equal(changed.status, 200);
  assert.notEqual(changed.headers.get("etag"), etag);
  assert.equal(await changed.text(), "novo vídeo");
});
