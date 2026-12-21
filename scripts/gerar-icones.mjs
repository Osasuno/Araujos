/**
 * Gera os icones do PWA a partir de um SVG, para nao depender de arquivo
 * binario sem origem no repositorio. Rode `npm run icones` depois de mudar
 * a cor da marca ou o desenho.
 */
import { statSync } from "node:fs";
import sharp from "sharp";

const MARCA = "#4f46e5";

/**
 * "A" de Araujos desenhado como path, sem depender de fonte instalada.
 * `escala` encolhe o desenho em torno do centro (256,256): 1 = cheio,
 * 0.78 = dentro da zona segura exigida por icone maskable.
 */
function letra(escala) {
  const p = (v) => v * escala + 256 * (1 - escala);
  return `
  <path d="M256 ${p(104)} L${p(404)} ${p(412)} H${p(338)} L256 ${p(238)} L${p(174)} ${p(412)} H${p(108)} Z" fill="#fff"/>
  <rect x="${p(196)}" y="${p(300)}" width="${120 * escala}" height="${46 * escala}" rx="${8 * escala}" fill="#fff"/>`;
}

const svg = (raio, escala) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${raio}" fill="${MARCA}"/>${letra(escala)}
</svg>`,
  );

const alvos = [
  { arquivo: "public/icon-192.png", tamanho: 192, svg: svg(96, 1) },
  { arquivo: "public/icon-512.png", tamanho: 512, svg: svg(96, 1) },
  // maskable: fundo sangra ate a borda, desenho recuado
  { arquivo: "public/icon-maskable-512.png", tamanho: 512, svg: svg(0, 0.78) },
  // iOS aplica a propria mascara, entao o arquivo vai sem canto arredondado
  { arquivo: "public/apple-icon.png", tamanho: 180, svg: svg(0, 1) },
];

for (const alvo of alvos) {
  await sharp(alvo.svg)
    .resize(alvo.tamanho, alvo.tamanho)
    .png({ compressionLevel: 9 })
    .toFile(alvo.arquivo);

  console.log(
    `${alvo.arquivo} -> ${alvo.tamanho}px, ${statSync(alvo.arquivo).size} bytes`,
  );
}
