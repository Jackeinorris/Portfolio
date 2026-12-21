import test from "node:test";
import assert from "node:assert/strict";
import worker, { parseRange } from "../worker/index.mjs";

const SIZE = 1000;
const video = new Uint8Array(SIZE).map((_, i) => i % 251);
const ETAG = '"etag-zootropio"';

function fakeBucket(files) {
  const meta = (key, data) => ({ key, size: data.length, etag: "etag-zootropio", httpEtag: ETAG, writeHttpMetadata: (headers) => headers.set("content-type", "application/octet-stream") });
  return {
    async head(key) { return files[key] ? meta(key, files[key]) : null; },
    async get(key, options = {}) {
      const data = files[key];
      if (!data) return null;
      const offset = options.range?.offset ?? 0;
      const length = options.range?.length ?? data.length - offset;
      return { ...meta(key, data), body: new Blob([data.subarray(offset, offset + length)]).stream() };
    },
  };
}
const assets = { fetch: async (request) => new Response("asset " + new URL(request.url).pathname, { headers: { "x-from": "assets" } }) };
const env = { MAPA_VIDEOS: fakeBucket({ "zootropio.mp4": video }), ASSETS: assets };
const URL_VIDEO = "https://jvdiasfilms.com.br/mapa/media/videos/zootropio.mp4";

async function call(headers = {}, { method = "GET", url = URL_VIDEO, environment = env } = {}) {
  const response = await worker.fetch(new Request(url, { method, headers }), environment);
  const body = method === "HEAD" ? new Uint8Array() : new Uint8Array(await response.arrayBuffer());
  return { response, body, header: (name) => response.headers.get(name) };
}

test("sem Range: 200 com o arquivo inteiro e anúncio de suporte a trechos", async () => {
  const { response, body, header } = await call();
  assert.equal(response.status, 200);
  assert.equal(header("accept-ranges"), "bytes");
  assert.equal(header("content-type"), "video/mp4");
  assert.equal(header("content-length"), String(SIZE));
  assert.deepEqual(body, video);
});

test("sonda do Safari bytes=0-1: 206 com dois bytes", async () => {
  const { response, body, header } = await call({ range: "bytes=0-1" });
  assert.equal(response.status, 206);
  assert.equal(header("content-range"), `bytes 0-1/${SIZE}`);
  assert.equal(header("content-length"), "2");
  assert.deepEqual(body, video.subarray(0, 2));
});

test("pedido inicial do Chromium bytes=0-: 206 com o arquivo inteiro", async () => {
  const { response, body, header } = await call({ range: "bytes=0-" });
  assert.equal(response.status, 206);
  assert.equal(header("content-range"), `bytes 0-999/${SIZE}`);
  assert.deepEqual(body, video);
});

test("salto para o meio: 206 com o trecho exato", async () => {
  const { response, body, header } = await call({ range: "bytes=500-599" });
  assert.equal(response.status, 206);
  assert.equal(header("content-range"), `bytes 500-599/${SIZE}`);
  assert.deepEqual(body, video.subarray(500, 600));
});

test("trecho aberto a partir do meio e fim além do tamanho são ajustados", async () => {
  assert.equal((await call({ range: "bytes=990-" })).header("content-range"), `bytes 990-999/${SIZE}`);
  const { body, header } = await call({ range: "bytes=990-5000" });
  assert.equal(header("content-range"), `bytes 990-999/${SIZE}`);
  assert.deepEqual(body, video.subarray(990));
});

test("sufixo bytes=-100: últimos 100 bytes", async () => {
  const { response, body, header } = await call({ range: "bytes=-100" });
  assert.equal(response.status, 206);
  assert.equal(header("content-range"), `bytes 900-999/${SIZE}`);
  assert.deepEqual(body, video.subarray(900));
});

test("trecho depois do fim: 416 com o tamanho real", async () => {
  const { response, header } = await call({ range: "bytes=1000-" });
  assert.equal(response.status, 416);
  assert.equal(header("content-range"), `bytes */${SIZE}`);
});

test("Range malformado ou com vários intervalos: arquivo inteiro com 200", async () => {
  for (const range of ["bytes=abc", "items=0-1", "bytes=0-1,5-6", "bytes=9-3", "bytes=-"]) {
    const { response, body } = await call({ range });
    assert.equal(response.status, 200, range);
    assert.equal(body.length, SIZE, range);
  }
});

test("If-None-Match igual: 304 sem corpo", async () => {
  assert.equal((await call({ "if-none-match": ETAG })).response.status, 304);
  assert.equal((await call({ "if-none-match": "W/" + ETAG })).response.status, 304);
  assert.equal((await call({ "if-none-match": '"outro"' })).response.status, 200);
});

test("If-Range: honra o trecho só com o validador atual", async () => {
  assert.equal((await call({ range: "bytes=0-1", "if-range": ETAG })).response.status, 206);
  const stale = await call({ range: "bytes=0-1", "if-range": '"antigo"' });
  assert.equal(stale.response.status, 200);
  assert.equal(stale.body.length, SIZE);
});

test("HEAD: cabeçalhos sem corpo", async () => {
  const { response, header } = await call({}, { method: "HEAD" });
  assert.equal(response.status, 200);
  assert.equal(header("content-length"), String(SIZE));
  assert.equal(header("accept-ranges"), "bytes");
});

test("fora do escopo ou ausente no bucket: cai nos arquivos estáticos", async () => {
  const cases = [
    ["https://jvdiasfilms.com.br/mapa/media/videos/zootropio.jpg", "GET"],
    ["https://jvdiasfilms.com.br/mapa/media/videos/lanterna.mp4", "GET"],
    ["https://jvdiasfilms.com.br/mapa/media/videos/Zootropio.mp4", "GET"],
    ["https://jvdiasfilms.com.br/mapa/media/videos/sub/zootropio.mp4", "GET"],
    ["https://jvdiasfilms.com.br/mapa/", "GET"],
    [URL_VIDEO, "POST"],
  ];
  for (const [url, method] of cases) {
    const { header } = await call({}, { url, method });
    assert.equal(header("x-from"), "assets", `${method} ${url}`);
  }
  const semBucket = await call({ range: "bytes=0-1" }, { environment: { ASSETS: assets } });
  assert.equal(semBucket.header("x-from"), "assets");
});

test("parseRange cobre os limites", () => {
  assert.equal(parseRange(null, 10), null);
  assert.deepEqual(parseRange("bytes=0-0", 10), { start: 0, end: 0 });
  assert.deepEqual(parseRange("bytes=-20", 10), { start: 0, end: 9 });
  assert.equal(parseRange("bytes=-0", 10), "unsatisfiable");
  assert.equal(parseRange("bytes=10-", 10), "unsatisfiable");
  assert.equal(parseRange(" bytes=2-3 ", 10).start, 2);
});

test("GET simples só faz um get, HEAD e acerto de cache não abrem o corpo", async (t) => {
  const bucket = fakeBucket({ "zootropio.mp4": video });
  const head = t.mock.method(bucket, "head");
  const get = t.mock.method(bucket, "get");
  const environment = { ...env, MAPA_VIDEOS: bucket };
  assert.deepEqual((await call({}, { environment })).body, video);
  assert.equal(head.mock.callCount(), 0);
  assert.equal(get.mock.callCount(), 1);
  const result = await call({ range: "bytes=9999-" }, { method: "HEAD", environment });
  assert.equal(result.response.status, 200);
  assert.equal(result.response.body, null);
  assert.equal(result.header("content-length"), String(SIZE));
  assert.equal((await call({ "if-none-match": ETAG }, { environment })).response.status, 304);
  assert.equal(head.mock.callCount(), 2);
  assert.equal(get.mock.callCount(), 1);
});

test("falhas de head e get mantêm o pedido na cópia estática e omitem dados do visitante", async (t) => {
  const log = t.mock.method(console, "warn", () => {});
  for (const [step, headers] of [["head", { range: "bytes=0-1" }], ["get", {}], ["get", { range: "bytes=42-" }]]) {
    const bucket = fakeBucket({ "zootropio.mp4": video });
    bucket[step] = async () => { throw new Error("detalhe privado"); };
    const environment = { MAPA_VIDEOS: bucket, ASSETS: { async fetch(req) {
      assert.equal(req.headers.get("range"), headers.range ?? null);
      return new Response("cópia");
    } } };
    const { body } = await call({ ...headers, cookie: "privado" }, { url: URL_VIDEO + "?dado=privado", environment });
    assert.equal(new TextDecoder().decode(body), "cópia");
    const entry = log.mock.calls.at(-1).arguments[0];
    assert.equal(entry.video, "zootropio.mp4");
    assert.equal(entry.stage, step);
    assert.equal(entry.status, 200);
    assert.doesNotMatch(JSON.stringify(entry), /privado/);
  }
  assert.equal(log.mock.callCount(), 3);
});

test("se ambas as origens falham, o erro é temporário e sem cache, inclusive em HEAD", async (t) => {
  t.mock.method(console, "warn", () => {});
  const fail = async () => { throw new Error("interno"); };
  for (const fetch of [fail, async () => new Response("interno", { status: 500 })]) {
    for (const method of ["HEAD", "GET"]) {
      const environment = { MAPA_VIDEOS: { head: fail, get: fail }, ASSETS: { fetch } };
      const { response, header } = await call({}, { method, environment });
      assert.equal(response.status, 503);
      assert.equal(header("cache-control"), "no-store");
      assert.equal(response.body, null);
    }
  }
});

test("troca entre head e get refaz o intervalo com a versão nova e reavalia If-Range", async () => {
  const current = video.slice(0, 201);
  for (const conditional of [false, true]) {
    const files = { "zootropio.mp4": video };
    const bucket = fakeBucket(files);
    let calls = 0;
    const original = bucket.get;
    const head = bucket.head;
    const update = object => ({ ...object, etag: "novo", httpEtag: '"novo"' });
    bucket.head = async key => calls ? update(await head(key)) : head(key);
    bucket.get = async (key, options) => {
      if (++calls === 1) {
        files[key] = current;
        assert.equal(options.onlyIf.etagMatches, "etag-zootropio");
        return update(await head(key)); // R2 retorna só os metadados quando a condição falha.
      }
      assert.equal(options.onlyIf.etagMatches, "novo");
      return update(await original(key, options));
    };
    const headers = { range: "bytes=199-" };
    if (conditional) headers["if-range"] = ETAG;
    const { body, response, header } = await call(headers, { environment: { ...env, MAPA_VIDEOS: bucket } });
    assert.equal(calls, 2);
    assert.equal(header("etag"), '"novo"');
    assert.equal(response.status, conditional ? 200 : 206);
    assert.equal(header("content-range"), conditional ? null : "bytes 199-200/201");
    assert.deepEqual(body, conditional ? current : current.slice(199));
    assert.equal(Number(header("content-length")), body.length);
  }
});

test("duas trocas consecutivas param na cópia estática sem combinar versões", async (t) => {
  t.mock.method(console, "warn", () => {});
  const bucket = fakeBucket({ "zootropio.mp4": video });
  const get = t.mock.method(bucket, "get", async key => bucket.head(key));
  const { header } = await call({ range: "bytes=1-2" }, { environment: { ...env, MAPA_VIDEOS: bucket } });
  assert.equal(get.mock.callCount(), 2);
  assert.equal(header("x-from"), "assets");
});

test("se o arquivo encolher, descarta o corpo incompatível e devolve 416 com o novo tamanho", async (t) => {
  const files = { "zootropio.mp4": video };
  const bucket = fakeBucket(files);
  const cancel = t.mock.fn();
  const get = t.mock.method(bucket, "get", async key => {
    files[key] = video.slice(0, 200);
    return { ...await bucket.head(key), body: new ReadableStream({ cancel }) };
  });
  const result = await call({ range: "bytes=500-599" }, { environment: { ...env, MAPA_VIDEOS: bucket } });
  assert.equal(result.response.status, 416);
  assert.equal(result.header("content-range"), "bytes */200");
  assert.equal(result.body.length, 0);
  assert.equal(get.mock.callCount(), 1);
  assert.equal(cancel.mock.callCount(), 1);
});

test("uma remoção depois de head recorre à cópia uma única vez", async (t) => {
  const log = t.mock.method(console, "warn", () => {});
  const bucket = fakeBucket({ "zootropio.mp4": video });
  bucket.get = async () => null;
  const fetch = t.mock.fn(assets.fetch);
  const { header } = await call({ range: "bytes=0-1" }, { environment: { MAPA_VIDEOS: bucket, ASSETS: { fetch } } });
  assert.equal(header("x-from"), "assets");
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0].reason, "missing");
});

test("uma interrupção depois do início chega ao player sem anexar outra resposta", async (t) => {
  const bucket = fakeBucket({ "zootropio.mp4": video });
  const fetch = t.mock.fn(assets.fetch);
  bucket.get = async key => ({
    ...await bucket.head(key),
    body: new ReadableStream({
      start(controller) { controller.enqueue(video.slice(0, 2)); },
      pull(controller) { controller.error(new Error("interrompido")); },
    }),
  });
  const response = await worker.fetch(new Request(URL_VIDEO), { MAPA_VIDEOS: bucket, ASSETS: { fetch } });
  const reader = response.body.getReader();
  assert.deepEqual((await reader.read()).value, video.slice(0, 2));
  await assert.rejects(reader.read(), /interrompido/);
  assert.equal(fetch.mock.callCount(), 0);
});

test("um MP4 fora do inventário não acessa o bucket", async (t) => {
  const read = t.mock.fn(async () => null);
  const environment = { ...env, MAPA_VIDEOS: { head: read, get: read } };
  await call({}, { url: URL_VIDEO.replace("zootropio", "outro"), environment });
  assert.equal(read.mock.callCount(), 0);
});
