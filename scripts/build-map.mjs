// Etapa opcional de importação do mapa. O build normal usa o resultado versionado.
// npm run build:map -- ../Mapa
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.resolve(root, process.argv[2] || "../Mapa");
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

// Adapta apenas NodeThumbnail antes de compilar. Não modificar o projeto acadêmico
// nem substituir URLs no JS minificado, que também contém as imagens dos painéis.
let adapted = false;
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
      name: "portfolio-map-thumbnails",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/src/App.tsx")) return;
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
const dest = path.join(root, "mapa");
const html = result.output.find(file => file.fileName === "index.html");
if (!html) throw new Error("O Vite não gerou a entrada do mapa.");
for (const file of result.output) {
  if (file.fileName === "index.html") continue;
  const output = path.join(dest, file.fileName);
  const content = file.type === "chunk" ? file.code : file.source;
  // Preserve os finais de linha do checkout nos arquivos com o mesmo hash.
  if (typeof content === "string" && existsSync(output) &&
      (await readFile(output, "utf8")).replaceAll("\r\n", "\n") === content) continue;
  await writeFile(output, content);
}
// O Vite mistura quebras do checkout Windows com as geradas ao mover o script.
const entry = Buffer.from(html.source).toString("utf8").replace(/\r+\n/g, "\n");
// A recuperação da entrada precisa funcionar mesmo quando o módulo do Vite falha.
if (entry.includes('src="/mapa/entrada.js"')) {
  await writeFile(path.join(dest, "entrada.js"), await readFile(path.join(source, "public", "entrada.js")));
}
await writeFile(path.join(dest, "index.html"), entry);
