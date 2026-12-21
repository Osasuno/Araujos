"use client";

import { useState } from "react";
import { CRIATURAS, type IdCriatura } from "@/components/criaturas";

/**
 * Vitrine do login: amostra do que a estamparia produz.
 *
 * As criaturas sao vetor geometrico desenhado a mao em scripts/criaturas/*.svg
 * e convertidas em componente por `npm run criaturas`. A nota de cada uma liga
 * a estampa a tecnica correta, que e a regra que o sistema valida nos pedidos.
 */
const AMOSTRAS: {
  id: IdCriatura;
  nome: string;
  tecnica: string;
  nota: string;
}[] = [
  {
    id: "dragao",
    nome: "Dragao",
    tecnica: "DTF",
    nota: "Traco fechado em peca escura. Sublimacao nao imprime em preto, entao essa so sai em DTF.",
  },
  {
    id: "fenix",
    nome: "Fenix",
    tecnica: "Sublimacao",
    nota: "Tons quentes em poliester branco. A tinta entra na fibra, nao forma camada e nao descasca.",
  },
  {
    id: "minotauro",
    nome: "Minotauro",
    tecnica: "DTF",
    nota: "Area chapada grande, em qualquer cor de malha, inclusive algodao.",
  },
];

export function Vitrine() {
  const [indice, setIndice] = useState(0);
  const atual = AMOSTRAS[indice];
  const Criatura = CRIATURAS[atual.id];

  return (
    <div className="flex flex-col justify-between gap-6 bg-[#1e1b4b] p-8 lg:p-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
          Estamparia
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
          Araujos
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-indigo-200">
          DTF e sublimacao sob encomenda, a partir de uma peca.
        </p>
      </div>

      <div className="mx-auto w-full max-w-[250px]">
        <Criatura
          className="h-auto w-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
          role="img"
          aria-label={`Estampa geometrica de ${atual.nome}`}
        />
      </div>

      <div>
        <div
          role="tablist"
          aria-label="Escolher estampa"
          className="flex justify-center gap-1.5"
        >
          {AMOSTRAS.map((a, i) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={i === indice}
              onClick={() => setIndice(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                i === indice
                  ? "bg-white/15 text-white"
                  : "text-indigo-300 hover:bg-white/5"
              }`}
            >
              {a.nome}
            </button>
          ))}
        </div>

        <div className="mt-3 min-h-[76px] rounded-lg bg-white/5 p-3 text-center">
          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            {atual.tecnica}
          </span>
          <p className="mt-1.5 text-xs leading-relaxed text-indigo-200">
            {atual.nota}
          </p>
        </div>
      </div>
    </div>
  );
}
