// A cópia estática pode ignorar Range quando o vídeo ainda não está no cache.
// Preferimos o R2 para permitir saltos inclusive no primeiro acesso (B-004 do Museu).
import { VIDEO_FILES } from "./video-files.mjs";

const VIDEO_PREFIX = "/mapa/media/videos/";
const ONE_DAY = 86400;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const key = pathname.startsWith(VIDEO_PREFIX) ? pathname.slice(VIDEO_PREFIX.length) : "";
    if (!VIDEO_FILES.includes(key) || !["GET", "HEAD"].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }
    const fallback = (stage, reason) => staticVideo(request, env.ASSETS, key, stage, reason);
    if (!env.MAPA_VIDEOS) return fallback("binding", "missing");
    return serveVideo(request, env.MAPA_VIDEOS, key, fallback);
  },
};

async function staticVideo(request, assets, video, stage, reason) {
  let response;
  try {
    response = await assets.fetch(request);
    if (response.status >= 500) {
      await response.body?.cancel();
      response = null;
    }
  } catch {
    response = null;
  }
  // Registra só o nome conhecido e o desfecho. Nunca a URL, os cabeçalhos ou a exceção.
  console.warn({ event: "video-fallback", video, stage, reason, status: response?.status ?? 503 });
  return response ?? new Response(null, {
    status: 503, headers: { "cache-control": "no-store", "retry-after": "5" },
  });
}

// A contingência só pode começar antes do envio. Se um fluxo já aberto falhar,
// o player do Museu oferece nova tentativa na posição em que a reprodução parou.
export async function serveVideo(request, bucket, key, fallback = () => null) {
  let stage = "get";
  try {
    if (request.method === "GET" && !request.headers.has("range") && !request.headers.has("if-none-match")) {
      const object = await bucket.get(key);
      if (!object) return fallback(stage, "missing");
      return new Response(object.body, videoPlan(request, object));
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      stage = "head";
      const meta = await bucket.head(key);
      if (!meta) return fallback(stage, "missing");
      const plan = videoPlan(request, meta);
      if (request.method === "HEAD" || plan.status === 304 || plan.status === 416) {
        return new Response(null, plan);
      }

      stage = "get";
      const options = { onlyIf: { etagMatches: meta.etag } };
      const { range } = plan;
      if (range) options.range = { offset: range.start, length: range.end - range.start + 1 };
      const object = await bucket.get(key, options);
      if (!object) return fallback(stage, "missing");
      // Em caso de troca, R2 pode devolver só metadados. Recalcule inclusive
      // If-Range e o fim do intervalo com a versão nova, no máximo uma vez.
      if (!object.body || object.httpEtag !== meta.httpEtag || object.size !== meta.size ||
          object.version !== meta.version) {
        await object.body?.cancel();
        continue;
      }
      return new Response(object.body, plan);
    }
    return fallback(stage, "changed");
  } catch {
    return fallback(stage, "unavailable");
  }
}

// Mesmas decisões de cache e intervalo no Worker e no servidor local.
export function videoPlan(request, meta) {
  const { size, httpEtag } = meta;
  const headers = new Headers();
  meta.writeHttpMetadata(headers);
  headers.set("content-type", "video/mp4");
  headers.set("accept-ranges", "bytes");
  headers.set("etag", httpEtag);
  headers.set("cache-control", `public, max-age=${ONE_DAY}`);
  headers.set("x-content-type-options", "nosniff");

  if (etagMatches(request.headers.get("if-none-match"), httpEtag)) {
    return { status: 304, headers, range: null };
  }
  const ifRange = request.headers.get("if-range");
  const allowed = request.method === "GET" && (!ifRange || ifRange === httpEtag);
  const range = allowed ? parseRange(request.headers.get("range"), size) : null;
  if (range === "unsatisfiable") {
    headers.set("content-range", `bytes */${size}`);
    return { status: 416, headers, range: null };
  }
  if (range) headers.set("content-range", `bytes ${range.start}-${range.end}/${size}`);
  headers.set("content-length", String(range ? range.end - range.start + 1 : size));
  return { status: range ? 206 : 200, headers, range };
}

// Interpreta um único intervalo "bytes=início-fim". Retorna null quando o cabeçalho deve ser ignorado
// (ausente, malformado ou com vários intervalos; a resposta é o arquivo inteiro, como permite a RFC 9110)
// e "unsatisfiable" quando o intervalo começa depois do fim do arquivo (416).
export function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, startText, endText] = match;
  if (startText === "" && endText === "") return null;

  if (startText === "") {
    const suffix = Number(endText);
    if (suffix === 0 || size === 0) return "unsatisfiable";
    const length = Math.min(suffix, size);
    return { start: size - length, end: size - 1 };
  }

  const start = Number(startText);
  if (start >= size) return "unsatisfiable";
  const end = endText === "" ? size - 1 : Math.min(Number(endText), size - 1);
  if (end < start) return null;
  return { start, end };
}

function etagMatches(header, etag) {
  if (!header) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((value) => value.trim().replace(/^W\//, "") === etag);
}
