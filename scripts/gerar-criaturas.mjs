/**
 * Gera src/components/criaturas.tsx a partir de scripts/criaturas/*.svg.
 *
 * Emite duas coisas:
 *
 *  1. `SimbolosCriaturas` - cada criatura uma unica vez dentro de <symbol>.
 *     O campo do login instancia ~66 criaturas; repetir o SVG inteiro em cada
 *     uma colocaria ~2000 <polygon> no DOM. Com <use> sao 4 definicoes e 66
 *     referencias leves.
 *
 *  2. `CAMPO_LOGIN` - as posicoes, em tres camadas de profundidade. Gerado com
 *     PRNG de semente fixa e gravado como array literal: o app nao sorteia
 *     nada em runtime, entao servidor e cliente renderizam igual e a
 *     composicao nao muda sozinha entre deploys.
 *
 * Rode `npm run criaturas` depois de editar um .svg ou mexer na densidade.
 */
import { readFileSync, writeFileSync } from "node:fs";

const CRIATURAS = ["dragao", "fenix", "minotauro", "kraken"];

// ---------------------------------------------------------------- simbolos

function corpoDe(nome) {
  return readFileSync(`scripts/criaturas/${nome}.svg`, "utf8")
    .replace(/<\?xml[^>]*\?>/, "")
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>/, "")
    // fundo opaco existe so para conferir o desenho isolado no preview
    .replace(/<rect width="400" height="400" fill="#1e1b4b"\s*\/>/, "")
    // comentario XML nao e valido em JSX
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\n\s*\n/g, "\n")
    .trim();
}

// ---------------------------------------------------------------- posicoes

/** PRNG deterministico: mesma semente, mesmo arranjo, sempre. */
function mulberry32(semente) {
  return function () {
    semente |= 0;
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261221);
const entre = (a, b) => a + rnd() * (b - a);
const arredonda = (n, casas = 2) => Number(n.toFixed(casas));
const sorteia = (lista) => lista[Math.floor(rnd() * lista.length)];

/**
 * Distribui em grade com deslocamento aleatorio dentro da celula. Grade pura
 * fica mecanica; posicao puramente aleatoria deixa buraco e amontoado. A
 * grade garante cobertura, o deslocamento quebra o padrao.
 */
function emGrade({ colunas, linhas, tamanho, opacidade, giro, folga = 0 }) {
  const pecas = [];
  const larguraCelula = (100 + folga * 2) / colunas;
  const alturaCelula = (100 + folga * 2) / linhas;

  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const t = entre(tamanho[0], tamanho[1]);
      pecas.push({
        id: sorteia(CRIATURAS),
        x: arredonda(-folga + coluna * larguraCelula + entre(0, larguraCelula * 0.55) - t / 2),
        y: arredonda(-folga + linha * alturaCelula + entre(0, alturaCelula * 0.55) - t / 2),
        t: arredonda(t),
        g: arredonda(entre(giro[0], giro[1]), 1),
        o: arredonda(entre(opacidade[0], opacidade[1]), 3),
      });
    }
  }
  return pecas;
}

const CAMPO = [
  // vulto grande: textura, atras de tudo
  ...emGrade({
    colunas: 4,
    linhas: 3,
    tamanho: [22, 32],
    opacidade: [0.17, 0.25],
    giro: [-18, 18],
    folga: 8,
  }),
  // camada media: e o que de fato preenche a tela
  ...emGrade({
    colunas: 8,
    linhas: 6,
    tamanho: [7.5, 12.5],
    opacidade: [0.46, 0.74],
    giro: [-22, 22],
    folga: 4,
  }),
  // frente: poucas pecas nitidas, onde o olho pousa
  ...emGrade({
    colunas: 4,
    linhas: 3,
    tamanho: [4.5, 7],
    opacidade: [0.9, 1],
    giro: [-14, 14],
  }),
];

// ---------------------------------------------------------------- saida

const simbolos = CRIATURAS.map((nome) => {
  const corpo = corpoDe(nome)
    .split("\n")
    .map((l) => `        ${l}`)
    .join("\n");
  return `      <symbol id="cr-${nome}" viewBox="0 0 400 400">\n${corpo}\n      </symbol>`;
}).join("\n");

const linhasCampo = CAMPO.map(
  (p) => `  { id: "${p.id}", x: ${p.x}, y: ${p.y}, t: ${p.t}, g: ${p.g}, o: ${p.o} },`,
).join("\n");

const saida = `// GERADO POR scripts/gerar-criaturas.mjs - NAO EDITE A MAO.
// Edite scripts/criaturas/*.svg e rode \`npm run criaturas\`.

/** Uma instancia no campo: id, posicao x/y, tamanho t, giro g e opacidade o. */
export type PecaCampo = {
  id: IdCriatura;
  x: number;
  y: number;
  t: number;
  g: number;
  o: number;
};

export const IDS_CRIATURAS = ${JSON.stringify(CRIATURAS)} as const;

export type IdCriatura = (typeof IDS_CRIATURAS)[number];

/**
 * Definicoes das criaturas. Renderize UMA vez na pagina; as instancias
 * referenciam por <use href="#cr-nome">.
 */
export function SimbolosCriaturas() {
  return (
    <svg width="0" height="0" aria-hidden className="absolute">
      <defs>
${simbolos}
      </defs>
    </svg>
  );
}

export const CAMPO_LOGIN: PecaCampo[] = [
${linhasCampo}
];
`;

writeFileSync("src/components/criaturas.tsx", saida);

// Mesmo arranjo em JSON para o preview ler. Sem isso o preview teria uma copia
// das posicoes e as duas versoes divergiriam na primeira alteracao.
writeFileSync("scripts/criaturas/campo.json", JSON.stringify(CAMPO, null, 1));

console.log(
  `src/components/criaturas.tsx: ${CRIATURAS.length} simbolos, ${CAMPO.length} instancias no campo`,
);
