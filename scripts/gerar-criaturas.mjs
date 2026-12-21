/**
 * Converte os SVGs de scripts/criaturas/ em componentes React.
 *
 * Inline em vez de <img src="*.svg">: o otimizador do next/image exige
 * `dangerouslyAllowSVG` para servir SVG, e essa flag vale para o projeto
 * inteiro. Como as criaturas sao estaticas e pequenas (< 3 KB), inline sai
 * mais barato que abrir essa porta.
 *
 * Fonte de verdade continua sendo o .svg. Rode `npm run criaturas` apos editar.
 */
import { readFileSync, writeFileSync } from "node:fs";

const CRIATURAS = [
  { arquivo: "dragao", componente: "Dragao" },
  { arquivo: "fenix", componente: "Fenix" },
  { arquivo: "minotauro", componente: "Minotauro" },
];

function paraJsx(svg) {
  return (
    svg
      // comentarios XML nao sao validos em JSX
      .replace(/<!--[\s\S]*?-->/g, "")
      // fundo opaco so existe para conferir no preview
      .replace(/<rect width="400" height="400" fill="#1e1b4b"\s*\/>/, "")
      .replace(/\s*width="400"\s*height="400"/, "")
      .replace(/<svg /, '<svg {...props} ')
      .replace(/\n\s*\n/g, "\n")
      .trim()
  );
}

const partes = CRIATURAS.map(({ arquivo, componente }) => {
  const svg = paraJsx(readFileSync(`scripts/criaturas/${arquivo}.svg`, "utf8"));
  const indentado = svg
    .split("\n")
    .map((l) => `    ${l}`)
    .join("\n");

  return `export function ${componente}(props: SVGProps<SVGSVGElement>) {
  return (
${indentado}
  );
}`;
});

const saida = `// GERADO POR scripts/gerar-criaturas.mjs - NAO EDITE A MAO.
// Edite scripts/criaturas/*.svg e rode \`npm run criaturas\`.
import type { SVGProps } from "react";

${partes.join("\n\n")}

export const CRIATURAS = {
${CRIATURAS.map((c) => `  ${c.arquivo}: ${c.componente},`).join("\n")}
} as const;

export type IdCriatura = keyof typeof CRIATURAS;
`;

writeFileSync("src/components/criaturas.tsx", saida);
console.log(
  `src/components/criaturas.tsx escrito com ${CRIATURAS.length} criaturas`,
);
