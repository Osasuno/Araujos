import {
  CAMPO_LOGIN,
  SimbolosCriaturas,
  type PecaCampo,
} from "@/components/criaturas";

/**
 * Fundo do login: campo de criaturas cobrindo a tela inteira.
 *
 * Posicoes vem de CAMPO_LOGIN, gerado por `npm run criaturas` com semente
 * fixa. Nada e sorteado em runtime: servidor e cliente precisam renderizar
 * exatamente o mesmo arranjo, senao a hidratacao quebra.
 *
 * Cada peca e um <svg> minimo com um <use> apontando para o <symbol>. Com 72
 * instancias, inline repetido colocaria mais de 2000 <polygon> na arvore.
 */
function Peca({ peca }: { peca: PecaCampo }) {
  return (
    <svg
      viewBox="0 0 400 400"
      className="absolute h-auto"
      style={{
        left: `${peca.x}%`,
        top: `${peca.y}%`,
        width: `${peca.t}%`,
        opacity: peca.o,
        transform: `rotate(${peca.g}deg)`,
      }}
    >
      <use href={`#cr-${peca.id}`} />
    </svg>
  );
}

export function CampoCriaturas() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <SimbolosCriaturas />
      {CAMPO_LOGIN.map((peca, i) => (
        <Peca key={`${peca.id}-${i}`} peca={peca} />
      ))}
      {/* Vinheta suave: segura o contraste do texto sem apagar a arte. */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#120d30]/45 via-[#120d30]/5 to-[#120d30]/50" />
    </div>
  );
}
