"use client";

import { useMemo } from "react";
import type { Tecnica } from "@/generated/prisma/enums";
import {
  calcularCustoItem,
  formatarBRL,
  margemEfetivaPct,
  sugerirPreco,
  validarTecnicaBlank,
  type DetalheCusto,
  type TaxasCusto,
} from "@/lib/dominio";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";

/**
 * Construtor de itens, compartilhado entre criar e editar pedido.
 *
 * Existe para os dois fluxos nao divergirem: se a validacao de sublimacao ou
 * o calculo de custo viverem em duas copias, uma delas fica para tras.
 */

export type ArteUI = {
  id: string;
  nome: string;
  status: string;
  tecnicas: Tecnica[];
  larguraCm: number;
  alturaCm: number;
};

export type BlankUI = {
  id: string;
  modelo: string;
  composicao: string;
  percentualPoliester: number;
  cor: string;
  corClara: boolean;
  tamanho: string;
  custoUnit: number;
};

export type Linha = {
  chave: string;
  arteId: string;
  blankId: string;
  tecnica: Tecnica;
  posicao: string;
  quantidade: number;
  larguraEstampaCm: number;
  alturaEstampaCm: number;
  precoUnit: number;
};

export type CalculoLinha = {
  chave: string;
  impedimentos: string[];
  custo: DetalheCusto | null;
  sugerido: number;
};

export const POSICOES = [
  { valor: "FRENTE", rotulo: "Frente" },
  { valor: "COSTAS", rotulo: "Costas" },
  { valor: "FRENTE_E_COSTAS", rotulo: "Frente e costas" },
  { valor: "MANGA", rotulo: "Manga" },
  { valor: "BOLSO", rotulo: "Bolso" },
  { valor: "BARRA", rotulo: "Barra" },
  { valor: "PERSONALIZADA", rotulo: "Outra" },
];

export const CANAIS = [
  { valor: "WHATSAPP", rotulo: "WhatsApp" },
  { valor: "INSTAGRAM", rotulo: "Instagram" },
  { valor: "LOJA_VIRTUAL", rotulo: "Loja virtual" },
  { valor: "MARKETPLACE", rotulo: "Marketplace" },
  { valor: "ATACADO", rotulo: "Atacado" },
  { valor: "PRESENCIAL", rotulo: "Presencial" },
  { valor: "INDICACAO", rotulo: "Indicacao" },
];

export const PAGAMENTOS = [
  { valor: "PIX", rotulo: "Pix" },
  { valor: "DINHEIRO", rotulo: "Dinheiro" },
  { valor: "CARTAO_CREDITO", rotulo: "Cartao credito" },
  { valor: "CARTAO_DEBITO", rotulo: "Cartao debito" },
  { valor: "BOLETO", rotulo: "Boleto" },
  { valor: "TRANSFERENCIA", rotulo: "Transferencia" },
];

export function novaLinha(artes: ArteUI[], blanks: BlankUI[]): Linha {
  const arte = artes[0];
  return {
    chave: crypto.randomUUID(),
    arteId: arte?.id ?? "",
    blankId: blanks[0]?.id ?? "",
    tecnica: arte?.tecnicas[0] ?? "DTF",
    posicao: "FRENTE",
    quantidade: 1,
    larguraEstampaCm: arte?.larguraCm ?? 21,
    alturaEstampaCm: arte?.alturaCm ?? 29.7,
    precoUnit: 0,
  };
}

export function rotuloBlank(b: BlankUI) {
  return `${b.modelo} · ${b.cor} · ${b.tamanho} (${formatarBRL(b.custoUnit)})`;
}

/**
 * Calculo apenas para feedback imediato na tela. O servidor recalcula tudo
 * antes de gravar: Server Action e endpoint publico, preco do browser nao vale.
 */
export function useCalculos(
  linhas: Linha[],
  artes: ArteUI[],
  blanks: BlankUI[],
  taxas: TaxasCusto,
  margemPadrao: number,
): CalculoLinha[] {
  return useMemo(
    () =>
      linhas.map((l) => {
        const blank = blanks.find((b) => b.id === l.blankId);
        const arte = artes.find((a) => a.id === l.arteId);

        const impedimentos = blank
          ? validarTecnicaBlank(l.tecnica, blank)
          : ["Selecione a peca."];

        if (arte && !arte.tecnicas.includes(l.tecnica)) {
          impedimentos.push(
            `A arte "${arte.nome}" nao esta marcada como compativel com ${
              l.tecnica === "DTF" ? "DTF" : "sublimacao"
            }.`,
          );
        }

        const custo = blank
          ? calcularCustoItem({
              tecnica: l.tecnica,
              custoBlank: blank.custoUnit,
              larguraEstampaCm: l.larguraEstampaCm || 0,
              alturaEstampaCm: l.alturaEstampaCm || 0,
              taxas,
            })
          : null;

        return {
          chave: l.chave,
          impedimentos,
          custo,
          sugerido: custo ? sugerirPreco(custo.total, margemPadrao) : 0,
        };
      }),
    [linhas, blanks, artes, taxas, margemPadrao],
  );
}

export function ListaItens({
  linhas,
  setLinhas,
  artes,
  blanks,
  calculos,
}: {
  linhas: Linha[];
  setLinhas: (atualizar: (atual: Linha[]) => Linha[]) => void;
  artes: ArteUI[];
  blanks: BlankUI[];
  calculos: CalculoLinha[];
}) {
  function atualizar(chave: string, mudanca: Partial<Linha>) {
    setLinhas((atual) =>
      atual.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)),
    );
  }

  return (
    <div className="space-y-3">
      {linhas.map((linha, indice) => {
        const calc = calculos[indice];
        const arteSelecionada = artes.find((a) => a.id === linha.arteId);

        return (
          <Painel key={linha.chave} titulo={`Item ${indice + 1}`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Selecao
                rotulo="Arte"
                nome={`arte-${linha.chave}`}
                value={linha.arteId}
                onChange={(e) => {
                  const arte = artes.find((a) => a.id === e.target.value);
                  atualizar(linha.chave, {
                    arteId: e.target.value,
                    larguraEstampaCm: arte?.larguraCm ?? linha.larguraEstampaCm,
                    alturaEstampaCm: arte?.alturaCm ?? linha.alturaEstampaCm,
                    tecnica: arte?.tecnicas[0] ?? linha.tecnica,
                  });
                }}
                opcoes={artes.map((a) => ({
                  valor: a.id,
                  rotulo:
                    a.status === "APROVADA" ? a.nome : `${a.nome} (nao aprovada)`,
                }))}
                dica={
                  arteSelecionada && arteSelecionada.status !== "APROVADA"
                    ? "Pedido fica em 'Aguardando arte'"
                    : undefined
                }
              />

              <Selecao
                rotulo="Peça"
                nome={`blank-${linha.chave}`}
                value={linha.blankId}
                onChange={(e) => atualizar(linha.chave, { blankId: e.target.value })}
                opcoes={blanks.map((b) => ({ valor: b.id, rotulo: rotuloBlank(b) }))}
              />

              <Selecao
                rotulo="Técnica"
                nome={`tecnica-${linha.chave}`}
                value={linha.tecnica}
                onChange={(e) =>
                  atualizar(linha.chave, { tecnica: e.target.value as Tecnica })
                }
                opcoes={[
                  { valor: "DTF", rotulo: "DTF" },
                  { valor: "SUBLIMACAO", rotulo: "Sublimação" },
                ]}
              />

              <Selecao
                rotulo="Posição"
                nome={`posicao-${linha.chave}`}
                value={linha.posicao}
                onChange={(e) => atualizar(linha.chave, { posicao: e.target.value })}
                opcoes={POSICOES}
              />

              <Campo
                rotulo="Qtd"
                nome={`qtd-${linha.chave}`}
                type="number"
                min="1"
                value={linha.quantidade}
                onChange={(e) =>
                  atualizar(linha.chave, {
                    quantidade: Math.max(1, Number(e.target.value) || 1),
                  })
                }
              />
              <Campo
                rotulo="Largura estampa (cm)"
                nome={`larg-${linha.chave}`}
                type="number"
                step="0.1"
                min="0.1"
                value={linha.larguraEstampaCm}
                onChange={(e) =>
                  atualizar(linha.chave, {
                    larguraEstampaCm: Number(e.target.value) || 0,
                  })
                }
              />
              <Campo
                rotulo="Altura estampa (cm)"
                nome={`alt-${linha.chave}`}
                type="number"
                step="0.1"
                min="0.1"
                value={linha.alturaEstampaCm}
                onChange={(e) =>
                  atualizar(linha.chave, {
                    alturaEstampaCm: Number(e.target.value) || 0,
                  })
                }
              />
              <Campo
                rotulo="Preço unitario (R$)"
                nome={`preco-${linha.chave}`}
                type="number"
                step="0.01"
                min="0"
                value={linha.precoUnit || ""}
                onChange={(e) =>
                  atualizar(linha.chave, {
                    precoUnit: Number(e.target.value) || 0,
                  })
                }
                dica={calc?.custo ? `sugerido ${formatarBRL(calc.sugerido)}` : undefined}
              />
            </div>

            {calc?.impedimentos.length ? (
              <div className="mt-3 space-y-1">
                {calc.impedimentos.map((m) => (
                  <Alerta key={m}>{m}</Alerta>
                ))}
              </div>
            ) : null}

            {calc?.custo ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>
                  area {calc.custo.areaComSobraCm2.toFixed(0)} cm² (c/ sobra)
                </span>
                <span>peca {formatarBRL(calc.custo.custoBlank)}</span>
                <span>insumo {formatarBRL(calc.custo.custoInsumo)}</span>
                <span>mao de obra {formatarBRL(calc.custo.maoDeObra)}</span>
                <span className="font-medium text-slate-900">
                  custo {formatarBRL(calc.custo.total)}
                </span>
                {linha.precoUnit > 0 ? (
                  <span
                    className={
                      margemEfetivaPct(calc.custo.total, linha.precoUnit) < 50
                        ? "font-medium text-amber-700"
                        : "font-medium text-emerald-700"
                    }
                  >
                    margem{" "}
                    {margemEfetivaPct(calc.custo.total, linha.precoUnit).toFixed(0)}%
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => atualizar(linha.chave, { precoUnit: calc.sugerido })}
                  className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-50"
                >
                  usar sugerido
                </button>
              </div>
            ) : null}

            {linhas.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  setLinhas((a) => a.filter((l) => l.chave !== linha.chave))
                }
                className="mt-3 text-xs text-red-600 hover:underline"
              >
                remover item
              </button>
            ) : null}
          </Painel>
        );
      })}

      <Botao
        type="button"
        variante="secundario"
        onClick={() => setLinhas((a) => [...a, novaLinha(artes, blanks)])}
      >
        + Adicionar item
      </Botao>
    </div>
  );
}

export function ResumoTotais({
  linhas,
  calculos,
  desconto,
}: {
  linhas: Linha[];
  calculos: CalculoLinha[];
  desconto: number;
}) {
  const bruto = linhas.reduce((s, l) => s + l.precoUnit * l.quantidade, 0);
  const custo = linhas.reduce(
    (s, l, i) => s + (calculos[i]?.custo?.total ?? 0) * l.quantidade,
    0,
  );
  const liquido = Math.max(0, bruto - desconto);
  const margem = margemEfetivaPct(custo, liquido);
  const pecas = linhas.reduce((s, l) => s + l.quantidade, 0);

  return (
    <Painel titulo="Resumo">
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600">{pecas} peca(s)</dt>
          <dd className="tabular-nums">{formatarBRL(bruto)}</dd>
        </div>
        {desconto > 0 ? (
          <div className="flex justify-between text-slate-600">
            <dt>Desconto</dt>
            <dd className="tabular-nums">- {formatarBRL(desconto)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between text-slate-600">
          <dt>Custo de produção</dt>
          <dd className="tabular-nums">{formatarBRL(custo)}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatarBRL(liquido)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600">Margem</dt>
          <dd
            className={`font-medium tabular-nums ${
              custo > 0 && margem < 50 ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {custo > 0 ? `${margem.toFixed(0)}%` : "--"}
          </dd>
        </div>
      </dl>
    </Painel>
  );
}
