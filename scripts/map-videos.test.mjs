import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { VIDEO_FILES } from "../worker/video-files.mjs";
import { verifyMapVideos, videoBucket } from "./map-videos.mjs";

function fixture(t) {
  const temp = fs.realpathSync(os.tmpdir());
  const root = fs.mkdtempSync(path.join(temp, "portfolio-video-test-"));
  t.after(() => {
    assert.equal(path.dirname(root), temp);
    assert.ok(path.basename(root).startsWith("portfolio-video-test-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const source = path.join(root, "Projeto Mapa");
  const copies = path.join(source, "public", "media", "videos");
  for (const dir of [path.join(root, "mapa", "media", "videos"), copies]) {
    fs.mkdirSync(dir, { recursive: true });
    for (const name of VIDEO_FILES) fs.writeFileSync(path.join(dir, name), name);
  }
  return { root, source, copies };
}

test("inventário local e comparação com o Mapa funcionam sem Wrangler nem configuração remota", async t => {
  const { root, source } = fixture(t);
  const expected = VIDEO_FILES.map(name => ({
    name, bytes: Buffer.byteLength(name), sha256: createHash("sha256").update(name).digest("hex"),
  }));
  assert.equal(new Set(VIDEO_FILES).size, 5);
  assert.deepEqual(await verifyMapVideos(root), expected);
  assert.deepEqual(await verifyMapVideos(root, { source }), expected);
});

test("a comparação detecta diferenças de tamanho e de conteúdo com tamanho igual", async t => {
  const { root, source, copies } = fixture(t);
  const file = path.join(copies, "lanterna.mp4");
  for (const data of ["curto", "LANTERNA.mp4"]) {
    fs.writeFileSync(file, data);
    await assert.rejects(verifyMapVideos(root, { source }), /lanterna\.mp4 diverge.*projeto Mapa.*SHA-256/);
  }
});

test("as duas pastas precisam dos cinco vídeos com conteúdo", async t => {
  const { root, source, copies } = fixture(t);
  fs.unlinkSync(path.join(copies, "zootropio.mp4"));
  await assert.rejects(verifyMapVideos(root, { source }), /Vídeo ausente.*zootropio\.mp4/);
  fs.writeFileSync(path.join(root, "mapa", "media", "videos", "lanterna.mp4"), "");
  await assert.rejects(verifyMapVideos(root), /Vídeo vazio.*lanterna\.mp4/);
});

test("o bucket é identificado pelo vínculo MAPA_VIDEOS", () => {
  const other = { binding: "OUTRO", bucket_name: "outro" };
  const video = { binding: "MAPA_VIDEOS", bucket_name: "videos-de-teste" };
  assert.equal(videoBucket({ r2_buckets: [other, video] }), "videos-de-teste");
  assert.throws(() => videoBucket({ r2_buckets: [other] }), /MAPA_VIDEOS/);
});
