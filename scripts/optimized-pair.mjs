import sharp from "sharp";

// A ferramenta de linha de comando e o gerador de capas usam a mesma compressão.
export function optimizedPair(source, maxWidth) {
  const base = sharp(source).resize({ width: maxWidth, withoutEnlargement: true });
  return Promise.all([
    base.clone().jpeg({ quality: 80, mozjpeg: true }).toBuffer({ resolveWithObject: true }),
    base.clone().webp({ quality: 80 }).toBuffer({ resolveWithObject: true }),
  ]);
}
