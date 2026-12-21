/**
 * Gera os icones do PWA a partir de scripts/criaturas/marca.svg, a mesma
 * fonte que o componente <Marca /> usa no app. Assim o icone instalado no
 * celular e o simbolo dentro do sistema nunca divergem.
 *
 * Rode `npm run icones` depois de editar a marca.
 */
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";

// Indigo escuro, o mesmo da arte do login. Nao use #4f46e5: e exatamente a
// cor do plano direito do "A", que sumiria no fundo.
const FUNDO = "#1e1b4b";

const CORPO = readFileSync("scripts/criaturas/marca.svg", "utf8")
  .replace(/<\?xml[^>]*\?>/, "")
  .replace(/<svg[^>]*>/, "")
  .replace(/<\/svg>/, "")
  // o fundo do arquivo existe so para conferir o desenho isolado
  .replace(/<rect width="400" height="400" fill="#1e1b4b"\s*\/>/, "")
  .replace(/<!--[\s\S]*?-->/g, "");

/**
 * `raio` arredonda o quadrado de fundo. `escala` encolhe o desenho em torno do
 * centro: 1 preenche, 0.74 fica dentro da zona segura exigida por maskable.
 *
 * O 1.3 compensa a margem que o desenho ja tem dentro do viewBox 400x400.
 */
const svg = (raio, escala) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${raio}" fill="${FUNDO}"/>
  <g transform="translate(256 256) scale(${(escala * 1.3).toFixed(4)}) translate(-200 -200)">
    ${CORPO}
  </g>
</svg>`,
  );

const alvos = [
  { arquivo: "public/icon-192.png", tamanho: 192, svg: svg(96, 1) },
  { arquivo: "public/icon-512.png", tamanho: 512, svg: svg(96, 1) },
  // maskable: fundo sangra ate a borda, desenho recuado
  { arquivo: "public/icon-maskable-512.png", tamanho: 512, svg: svg(0, 0.74) },
  // iOS aplica a propria mascara, entao vai sem canto arredondado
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
