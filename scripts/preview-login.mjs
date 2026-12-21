/**
 * Monta um preview PNG da composicao do login, lendo o MESMO arranjo que o app
 * usa (scripts/criaturas/campo.json, escrito por gerar-criaturas.mjs).
 * Serve para conferir densidade e contraste sem abrir navegador.
 *
 * Uso: node scripts/preview-login.mjs [largura] [altura]
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const L = Number(process.argv[2] ?? 1440);
const A = Number(process.argv[3] ?? 900);

const campo = JSON.parse(readFileSync("scripts/criaturas/campo.json", "utf8"));

const corpo = new Map();
for (const nome of ["dragao", "fenix", "minotauro", "kraken"]) {
  corpo.set(
    nome,
    readFileSync(`scripts/criaturas/${nome}.svg`, "utf8")
      .replace(/<\?xml[^>]*\?>/, "")
      .replace(/<svg[^>]*>/, "")
      .replace(/<\/svg>/, "")
      .replace(/<rect width="400" height="400" fill="#1e1b4b"\s*\/>/, "")
      .replace(/<!--[\s\S]*?-->/g, ""),
  );
}

const simbolos = [...corpo.entries()]
  .map(([nome, c]) => `<symbol id="cr-${nome}" viewBox="0 0 400 400">${c}</symbol>`)
  .join("\n");

// `width` em % no CSS resolve contra a largura; a altura vem do viewBox
// quadrado. Aqui reproduzimos isso usando a largura nos dois eixos.
const pecas = campo
  .map((p) => {
    const lado = (p.t / 100) * L;
    const x = (p.x / 100) * L;
    const y = (p.y / 100) * A;
    const cx = x + lado / 2;
    const cy = y + lado / 2;
    return `<g opacity="${p.o}" transform="rotate(${p.g} ${cx} ${cy})"><use href="#cr-${p.id}" x="${x}" y="${y}" width="${lado}" height="${lado}"/></g>`;
  })
  .join("\n");

const painel = Math.max(400, L * 0.34);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}">
  <defs>
    ${simbolos}
    <linearGradient id="vinheta" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#120d30" stop-opacity="0.45"/>
      <stop offset="0.5" stop-color="#120d30" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#120d30" stop-opacity="0.5"/>
    </linearGradient>
  </defs>
  <rect width="${L}" height="${A}" fill="#120d30"/>
  ${pecas}
  <rect width="${L}" height="${A}" fill="url(#vinheta)"/>
  <rect x="${L - painel}" y="0" width="${painel}" height="${A}" fill="#ffffff"/>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("/tmp/preview-login.png");
console.log(`/tmp/preview-login.png (${L}x${A}), ${campo.length} criaturas`);
