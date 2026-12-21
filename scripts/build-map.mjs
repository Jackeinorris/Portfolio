// Etapa opcional de importação do mapa. O build normal usa o resultado versionado.
// npm run build:map -- ../Mapa
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyMapVideos } from "./map-videos.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.resolve(root, process.argv[2] || "../Mapa");
// O Vite não copia public/. Compare os MP4 antes de regravar qualquer miniatura.
await verifyMapVideos(root, { source });
const fromMap = createRequire(path.join(source, "package.json"));
const { build } = fromMap("vite");
const react = fromMap("@vitejs/plugin-react").default;

// Miniaturas dos cartões e reproduções para leitura. Nas fichas de pessoas,
// os arquivos mais pesados ficam reservados à ampliação do acervo.
const groups = [
  [160, "people/", ["christiaan-huygens.jpeg", "john-ayrton-paris.jpg", "joseph-plateau.jpg",
    "emile-reynaud.jpg", "simon-von-stampfer.jpg", "daedalus-and-icarus.png"]],
  [240, "mechanisms/", ["projecao-luminosa.svg", "tambor-espelhos.png", "tira-zootropio.jpg", "uso-fenaquistoscopio.jpg"]],
  [384, "", ["lanterna.jpg", "taumatropio.png", "fenaquistoscopio.jpg", "zootropio.jpg", "praxinoscopio.jpg"]],
];

const thumbnails = {};
const archiveMedia = {
  "media/people/christiaan-huygens.jpeg": ["P-001", 960],
  "media/people/john-ayrton-paris.jpg": ["P-002", 960],
  "media/people/simon-von-stampfer.jpg": ["P-004", 960],
  "media/people/daedalus-and-icarus.png": ["P-006", 960],
  "media/mechanisms/uso-fenaquistoscopio.jpg": ["T-004", 768],
  "media/mechanisms/tira-zootropio.jpg": ["T-005", 768],
};
const archiveImages = {};
for (const [width, folder, files] of groups) {
  for (const file of files) {
    const relative = "media/" + folder + file;
    const name = "mapa-" + path.parse(file).name;
    const input = path.join(root, "mapa", relative);
    if (!(await readFile(input)).equals(await readFile(path.join(source, "public", relative)))) {
      throw new Error("A mídia do portfólio diverge da origem. Confira " + relative);
    }
    execFileSync(process.execPath, ["scripts/optimize-image.mjs", input, name, String(width)],
      { cwd: root, stdio: "inherit" });
    thumbnails[relative] = "/assets/images/optimized/" + name;
    const archive = archiveMedia[relative];
    if (archive) {
      const [archiveId, maxWidth] = archive;
      execFileSync(process.execPath, ["scripts/optimize-image.mjs", input, name + "-acervo", String(maxWidth)],
        { cwd: root, stdio: "inherit" });
      const base = thumbnails[relative] + "-acervo";
      const jpg = base + ".jpg";
      const webp = base + ".webp";
      const size = async url => (await stat(path.join(root, url))).size;
      // Gravuras com muitas hachuras às vezes ficam menores em JPEG.
      archiveImages[archiveId] = await size(webp) < await size(jpg) ? { jpg, webp } : { jpg };
    }
  }
}

// As adaptações são exclusivas da edição do portfólio. O projeto acadêmico e
// a navegação entre o mapa e as fichas continuam independentes desta saída.
const portfolioUrl = "/#museu";
const portfolioCss = await readFile(new URL("./map-portfolio.css", import.meta.url), "utf8");
const backIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 12H4m7-7-7 7 7 7"/>
        </svg>`;
const portfolioLink = `{!selectedNode && <a className="portfolio-return" href="${portfolioUrl}"
          aria-label="Voltar ao portfólio">
          ${backIcon}<span>Portfólio</span>
        </a>}`;

function replaceOnce(source, target, replacement) {
  if (source.split(target).length !== 2) {
    throw new Error("A entrada do museu mudou. Revise o retorno ao portfólio em " + target);
  }
  return source.replace(target, replacement);
}

let adapted = false;
let styled = false;
const result = await build({
  root: source,
  base: "/mapa/",
  configFile: false,
  define: { "import.meta.env.VITE_ARCHIVE_IMAGES": JSON.stringify(archiveImages) },
  build: { write: false, copyPublicDir: false },
  // A edição integrada usa as fontes já disponíveis e em cache no portfólio.
  experimental: {
    renderBuiltUrl(filename, { type }) {
      if (type === "public" && filename.startsWith("assets/fonts/")) return "/" + filename;
    },
  },
  plugins: [
    {
      name: "portfolio-map",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/styles.css")) {
          styled = true;
          return code + "\n" + portfolioCss;
        }
        if (!id.endsWith("/src/App.tsx")) return;
        code = replaceOnce(code, "<MuseumMark/>", portfolioLink + "\n        <MuseumMark/>");
        // Preserve o botão da ficha, inclusive o foco e o histórico de returnFromExhibit.
        code = replaceOnce(code, ">← Voltar ao mapa</button>",
          `>${backIcon}<span>Voltar ao mapa</span></button>`);
        const component = code.match(/function NodeThumbnail\([\s\S]*?\n\}/)?.[0];
        const target = /<img src=\{import\.meta\.env\.BASE_URL \+ media\.localPath\}[^\n]*?alt=""[^\n]*?\/>/g;
        const images = component?.match(target);
        if (images?.length !== 1) {
          throw new Error("A estrutura de NodeThumbnail mudou. Revise a integração do mapa.");
        }
        const original = images[0];
        const fallback = original.replace("import.meta.env.BASE_URL + media.localPath", 'thumbs[media.localPath] + ".jpg"');
        const picture = `(thumbs[media.localPath] ? <picture>
          <source type="image/webp" srcSet={thumbs[media.localPath] + ".webp"} />
          ${fallback}
        </picture> : ${original})`;
        adapted = true;
        return code.replace(component, () => component.replace(original, picture)) +
          "\nconst thumbs = " + JSON.stringify(thumbnails) + ";\n";
      },
    },
    react(),
  ],
});

if (!adapted) throw new Error("O mapa foi compilado sem miniaturas.");
if (!styled) throw new Error("A folha de estilos do mapa mudou. Revise o retorno ao portfólio.");
const dest = path.join(root, "mapa");
const html = result.output.find(file => file.fileName === "index.html");
if (!html) throw new Error("O Vite não gerou a entrada do mapa.");
// O Vite mistura quebras do checkout Windows com as geradas ao mover o script.
const page = replaceOnce(Buffer.from(html.source).toString("utf8").replace(/\r+\n/g, "\n"),
  '<a href="/">Voltar ao portfólio</a>', `<a href="${portfolioUrl}">Voltar ao portfólio</a>`);
// A prévia pertence ao portfólio e precisa estar disponível antes de iniciar o React.
const mapUrl = "https://jvdiasfilms.com.br/mapa/";
const shareTitle = "Museu da Ilusão | Mapa interativo do pré-cinema";
const shareDescription = "Explore 19 fichas sobre as origens do cinema. Concepção do mapa, interface e desenvolvimento por J. V. Dias.";
const shareImage = new URL("/assets/images/optimized/og-museu-da-ilusao.jpg", mapUrl).href;
const shareAlt = "Lanterna mágica em gravura dourada, entre o taumatrópio e o zootrópio sobre fundo verde.";

// A entrada precisa aceitar a transição da home antes do carregamento do CSS.
// As transições entre fichas continuam sob controle do próprio mapa.
const entry = replaceOnce(page, "    <style>", `    <link rel="canonical" href="${mapUrl}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:url" content="${mapUrl}">
    <meta property="og:title" content="${shareTitle}">
    <meta property="og:description" content="${shareDescription}">
    <meta property="og:image" content="${shareImage}">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${shareAlt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${shareTitle}">
    <meta name="twitter:description" content="${shareDescription}">
    <meta name="twitter:image" content="${shareImage}">
    <meta name="twitter:image:alt" content="${shareAlt}">
    <style>
      @media (prefers-reduced-motion: no-preference) {
        @view-transition { navigation: auto; }
      }`);
for (const file of result.output) {
  if (file.fileName === "index.html") continue;
  const output = path.join(dest, file.fileName);
  const content = file.type === "chunk" ? file.code : file.source;
  // Preserve os finais de linha do checkout nos arquivos com o mesmo hash.
  if (typeof content === "string" && existsSync(output) &&
      (await readFile(output, "utf8")).replaceAll("\r\n", "\n") === content) continue;
  await writeFile(output, content);
}
// A recuperação da entrada precisa funcionar mesmo quando o módulo do Vite falha.
if (entry.includes('src="/mapa/entrada.js"')) {
  await writeFile(path.join(dest, "entrada.js"), await readFile(path.join(source, "public", "entrada.js")));
}
await writeFile(path.join(dest, "index.html"), entry);
