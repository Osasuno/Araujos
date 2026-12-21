"use client";

import { useActionState, useMemo, useState } from "react";
import type { Tecnica } from "@/generated/prisma/enums";
import {
  calcularCustoItem,
  formatarBRL,
  margemEfetivaPct,
  sugerirPreco,
  validarTecnicaBlank,
  type TaxasCusto,
} from "@/lib/dominio";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { criarPedido, type EstadoPedido } from "../actions";

type Cliente = { id: string; nome: string };
type Arte = {
  id: string;
  nome: string;
  status: string;
  tecnicas: Tecnica[];
  larguraCm: number;
  alturaCm: number;
};
type BlankUI = {
  id: string;
  modelo: string;
  composicao: string;
  percentualPoliester: number;
  cor: string;
  corClara: boolean;
  tamanho: string;
  custoUnit: number;
};

type Linha = {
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

const POSICOES = [
  { valor: "FRENTE", rotulo: "Frente" },
  { valor: "COSTAS", rotulo: "Costas" },
  { valor: "FRENTE_E_COSTAS", rotulo: "Frente e costas" },
  { valor: "MANGA", rotulo: "Manga" },
  { valor: "BOLSO", rotulo: "Bolso" },
  { valor: "BARRA", rotulo: "Barra" },
  { valor: "PERSONALIZADA", rotulo: "Outra" },
];

const CANAIS = [
  { valor: "WHATSAPP", rotulo: "WhatsApp" },
  { valor: "INSTAGRAM", rotulo: "Instagram" },
  { valor: "LOJA_VIRTUAL", rotulo: "Loja virtual" },
  { valor: "MARKETPLACE", rotulo: "Marketplace" },
  { valor: "ATACADO", rotulo: "Atacado" },
  { valor: "PRESENCIAL", rotulo: "Presencial" },
  { valor: "INDICACAO", rotulo: "Indicacao" },
];

const PAGAMENTOS = [
  { valor: "PIX", rotulo: "Pix" },
  { valor: "DINHEIRO", rotulo: "Dinheiro" },
  { valor: "CARTAO_CREDITO", rotulo: "Cartao credito" },
  { valor: "CARTAO_DEBITO", rotulo: "Cartao debito" },
  { valor: "BOLETO", rotulo: "Boleto" },
  { valor: "TRANSFERENCIA", rotulo: "Transferencia" },
];

function rotuloBlank(b: BlankUI) {
  return `${b.modelo} · ${b.cor} · ${b.tamanho} (${formatarBRL(b.custoUnit)})`;
}

export function FormularioPedido({
  clientes,
  artes,
  blanks,
  taxas,
  margemPadrao,
}: {
  clientes: Cliente[];
  artes: Arte[];
  blanks: BlankUI[];
  taxas: TaxasCusto;
  margemPadrao: number;
}) {
  const [estado, acao, pendente] = useActionState<EstadoPedido, FormData>(
    criarPedido,
    {},
  );
  const [desconto, setDesconto] = useState(0);
  const [linhas, setLinhas] = useState<Linha[]>(() => [novaLinha()]);

  function novaLinha(): Linha {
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

  function atualizar(chave: string, mudanca: Partial<Linha>) {
    setLinhas((atual) =>
      atual.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)),
    );
  }

  // Calculo so para feedback imediato. O servidor recalcula antes de gravar.
  const calculos = useMemo(
    () =>
      linhas.map((l) => {
        const blank = blanks.find((b) => b.id === l.blankId);
        const arte = artes.find((a) => a.id === l.arteId);

        const impedimentos = blank
          ? validarTecnicaBlank(l.tecnica, blank)
          : ["Selecione a peca."];

        if (arte && !arte.tecnicas.includes(l.tecnica)) {
          impedimentos.push(
            `A arte "${arte.nome}" nao esta marcada como compativel com ${l.tecnica === "DTF" ? "DTF" : "sublimacao"}.`,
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

  const totais = useMemo(() => {
    const bruto = linhas.reduce((s, l) => s + l.precoUnit * l.quantidade, 0);
    const custo = linhas.reduce((s, l, i) => {
      const c = calculos[i]?.custo?.total ?? 0;
      return s + c * l.quantidade;
    }, 0);
    const liquido = Math.max(0, bruto - desconto);
    return {
      bruto,
      custo,
      liquido,
      margem: margemEfetivaPct(custo, liquido),
      pecas: linhas.reduce((s, l) => s + l.quantidade, 0),
    };
  }, [linhas, calculos, desconto]);

  const temImpedimento = calculos.some((c) => c.impedimentos.length > 0);
  const semPreco = linhas.some((l) => l.precoUnit <= 0);

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="itens" value={JSON.stringify(linhas)} />

      <Painel titulo="Dados do pedido">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Selecao
            rotulo="Cliente"
            nome="clienteId"
            required
            opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.nome }))}
          />
          <Selecao rotulo="Canal" nome="canal" opcoes={CANAIS} />
          <Campo rotulo="Prazo de entrega" nome="prazoEntrega" type="date" />
          <Selecao
            rotulo="Forma de pagamento"
            nome="formaPagamento"
            opcoes={PAGAMENTOS}
          />
          <Campo
            rotulo="Desconto (R$)"
            nome="desconto"
            type="number"
            step="0.01"
            min="0"
            value={desconto || ""}
            onChange={(e) => setDesconto(Number(e.target.value) || 0)}
          />
          <Campo rotulo="Observacoes" nome="observacoes" />
        </div>
      </Painel>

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
                      ? "Pedido entra em 'Aguardando arte'"
                      : undefined
                  }
                />

                <Selecao
                  rotulo="Peca"
                  nome={`blank-${linha.chave}`}
                  value={linha.blankId}
                  onChange={(e) =>
                    atualizar(linha.chave, { blankId: e.target.value })
                  }
                  opcoes={blanks.map((b) => ({
                    valor: b.id,
                    rotulo: rotuloBlank(b),
                  }))}
                />

                <Selecao
                  rotulo="Tecnica"
                  nome={`tecnica-${linha.chave}`}
                  value={linha.tecnica}
                  onChange={(e) =>
                    atualizar(linha.chave, {
                      tecnica: e.target.value as Tecnica,
                    })
                  }
                  opcoes={[
                    { valor: "DTF", rotulo: "DTF" },
                    { valor: "SUBLIMACAO", rotulo: "Sublimacao" },
                  ]}
                />

                <Selecao
                  rotulo="Posicao"
                  nome={`posicao-${linha.chave}`}
                  value={linha.posicao}
                  onChange={(e) =>
                    atualizar(linha.chave, { posicao: e.target.value })
                  }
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
                  rotulo="Preco unitario (R$)"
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
                  dica={
                    calc?.custo
                      ? `sugerido ${formatarBRL(calc.sugerido)}`
                      : undefined
                  }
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
                    onClick={() =>
                      atualizar(linha.chave, { precoUnit: calc.sugerido })
                    }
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
          onClick={() => setLinhas((a) => [...a, novaLinha()])}
        >
          + Adicionar item
        </Botao>
      </div>

      <Painel titulo="Resumo">
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">{totais.pecas} peca(s)</dt>
            <dd className="tabular-nums">{formatarBRL(totais.bruto)}</dd>
          </div>
          {desconto > 0 ? (
            <div className="flex justify-between text-slate-600">
              <dt>Desconto</dt>
              <dd className="tabular-nums">- {formatarBRL(desconto)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between text-slate-600">
            <dt>Custo de producao</dt>
            <dd className="tabular-nums">{formatarBRL(totais.custo)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatarBRL(totais.liquido)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">Margem</dt>
            <dd
              className={`tabular-nums font-medium ${
                totais.custo > 0 && totais.margem < 50
                  ? "text-amber-700"
                  : "text-emerald-700"
              }`}
            >
              {totais.custo > 0 ? `${totais.margem.toFixed(0)}%` : "--"}
            </dd>
          </div>
        </dl>
      </Painel>

      {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
      {semPreco ? (
        <Alerta tom="aviso">Defina o preco unitario de todos os itens.</Alerta>
      ) : null}

      <Botao type="submit" disabled={pendente || temImpedimento || semPreco}>
        {pendente ? "Criando..." : "Confirmar pedido e enviar para producao"}
      </Botao>
    </form>
  );
}
