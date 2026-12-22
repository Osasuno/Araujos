import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, margemEfetivaPct, paraNumero } from "@/lib/dominio";
import { COLUNAS } from "@/lib/kanban";
import { Alerta, Painel, Tabela, Titulo } from "@/components/ui";
import { EditorDados, EditorItens } from "./editor";
import { cancelarPedido, reabrirPedido } from "../actions";
import type { Linha } from "../itens-pedido";

const ROTULO_STATUS: Record<string, string> = {
  ORCAMENTO: "Orcamento",
  CONFIRMADO: "Confirmado",
  EM_PRODUCAO: "Em producao",
  PRONTO: "Pronto",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};

const ETAPAS_EDITAVEIS = ["AGUARDANDO_ARTE", "ARTE_APROVADA"];

export default async function PedidoPage({ params }: PageProps<"/pedidos/[id]">) {
  await exigirPapel("DONO", "MARKETING");
  const { id } = await params;

  const [pedido, artes, blanks, config] = await Promise.all([
    prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: { select: { id: true, nome: true, telefone: true } },
        itens: { orderBy: { id: "asc" }, include: { arte: true, blank: true } },
        ordens: { select: { id: true, etapa: true } },
      },
    }),
    prisma.arte.findMany({
      where: { status: { in: ["APROVADA", "ENVIADA_CLIENTE", "RASCUNHO"] } },
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        status: true,
        tecnicasCompativeis: true,
        larguraCm: true,
        alturaCm: true,
      },
    }),
    prisma.blank.findMany({
      where: { ativo: true },
      orderBy: [{ modelo: "asc" }, { cor: "asc" }, { tamanho: "asc" }],
    }),
    prisma.configuracaoCusto.findUnique({ where: { id: 1 } }),
  ]);

  if (!pedido) notFound();

  const valor = paraNumero(pedido.valorTotal);
  const custo = paraNumero(pedido.custoTotal);
  const etapa = pedido.ordens[0]?.etapa ?? null;
  const podeEditarItens =
    pedido.status !== "CANCELADO" &&
    pedido.ordens.every((o) => ETAPAS_EDITAVEIS.includes(o.etapa));

  const linhasIniciais: Linha[] = pedido.itens.map((i) => ({
    chave: i.id,
    arteId: i.arteId,
    blankId: i.blankId,
    tecnica: i.tecnica,
    posicao: i.posicao,
    quantidade: i.quantidade,
    larguraEstampaCm: paraNumero(i.larguraEstampaCm),
    alturaEstampaCm: paraNumero(i.alturaEstampaCm),
    precoUnit: paraNumero(i.precoUnit),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <Link href="/pedidos" className="text-sm text-marca-700 hover:underline">
          ← Pedidos
        </Link>
      </div>

      <Titulo
        descricao={`${pedido.cliente.nome} · ${pedido.dataPedido.toLocaleDateString("pt-BR")} · ${ROTULO_STATUS[pedido.status]}${
          etapa ? ` · ${COLUNAS.find((c) => c.etapa === etapa)?.rotulo ?? etapa}` : ""
        }`}
        acao={
          pedido.status !== "CANCELADO" ? (
            <form action={cancelarPedido}>
              <input type="hidden" name="id" value={pedido.id} />
              <button
                type="submit"
                className="rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
              >
                Cancelar pedido
              </button>
            </form>
          ) : null
        }
      >
        Pedido #{pedido.numero}
      </Titulo>

      {pedido.status === "CANCELADO" ? (
        <div className="space-y-2">
          <Alerta>
            Pedido cancelado. Fica no histórico para relatório de margem e de
            canal, mas sumiu do kanban.
          </Alerta>
          <form action={reabrirPedido}>
            <input type="hidden" name="id" value={pedido.id} />
            <button
              type="submit"
              className="rounded-lg bg-marca-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-marca-700"
            >
              Reabrir pedido
            </button>
          </form>
        </div>
      ) : null}

      <Painel titulo="Resumo">
        <dl className="grid gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Valor</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {formatarBRL(valor)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Custo</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {formatarBRL(custo)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Margem</dt>
            <dd
              className={`text-lg font-semibold tabular-nums ${
                custo > 0 && margemEfetivaPct(custo, valor) < 50
                  ? "text-amber-700"
                  : "text-emerald-700"
              }`}
            >
              {custo > 0 ? `${margemEfetivaPct(custo, valor).toFixed(0)}%` : "--"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Pagamento</dt>
            <dd className="text-lg font-semibold">
              {pedido.pago ? "Pago" : "Em aberto"}
            </dd>
          </div>
        </dl>
      </Painel>

      <EditorDados
        pedido={{
          id: pedido.id,
          canal: pedido.canal,
          prazoEntrega: pedido.prazoEntrega?.toISOString() ?? null,
          formaPagamento: pedido.formaPagamento,
          pago: pedido.pago,
          desconto: paraNumero(pedido.desconto),
          tipoNota: pedido.tipoNota,
          nfNumero: pedido.nfNumero,
          nfUrl: pedido.nfUrl,
          observacoes: pedido.observacoes,
        }}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Itens</h2>

        {!podeEditarItens ? (
          <>
            <Alerta tom="aviso">
              {pedido.status === "CANCELADO"
                ? "Pedido cancelado: itens congelados."
                : `A producao ja passou da fila (etapa ${etapa}). O filme ou o papel ja foi consumido, entao os itens nao podem mais mudar sem o custo gravado passar a mentir. Para alterar, cancele e refaca.`}
            </Alerta>

            <Tabela colunas={["Arte", "Peca", "Tecnica", "Qtd", "Preco", "Custo"]}>
              {pedido.itens.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-2 font-medium">{i.arte.nome}</td>
                  <td className="px-4 py-2 text-slate-600">
                    {i.blank.modelo} · {i.blank.cor} · {i.blank.tamanho}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {i.tecnica === "DTF" ? "DTF" : "Sublimacao"}
                    <span className="block text-[11px] text-slate-400">
                      {paraNumero(i.larguraEstampaCm).toFixed(1)} x{" "}
                      {paraNumero(i.alturaEstampaCm).toFixed(1)} cm
                    </span>
                  </td>
                  <td className="px-4 py-2 tabular-nums">{i.quantidade}</td>
                  <td className="px-4 py-2 tabular-nums">
                    {formatarBRL(paraNumero(i.precoUnit))}
                  </td>
                  <td className="px-4 py-2 tabular-nums text-slate-600">
                    {formatarBRL(paraNumero(i.custoUnit))}
                  </td>
                </tr>
              ))}
            </Tabela>
          </>
        ) : !config ? (
          <Alerta>
            Configure as taxas de custo em{" "}
            <Link href="/configuracao" className="underline">
              Custos
            </Link>{" "}
            para editar itens.
          </Alerta>
        ) : (
          <EditorItens
            pedidoId={pedido.id}
            linhasIniciais={linhasIniciais}
            descontoInicial={paraNumero(pedido.desconto)}
            artes={artes.map((a) => ({
              id: a.id,
              nome: a.nome,
              status: a.status,
              tecnicas: a.tecnicasCompativeis,
              larguraCm: paraNumero(a.larguraCm) || 21,
              alturaCm: paraNumero(a.alturaCm) || 29.7,
            }))}
            blanks={blanks.map((b) => ({
              id: b.id,
              modelo: b.modelo,
              composicao: b.composicao,
              percentualPoliester: b.percentualPoliester,
              cor: b.cor,
              corClara: b.corClara,
              tamanho: b.tamanho,
              custoUnit: paraNumero(b.custoUnit),
            }))}
            taxas={{
              custoFilmeDtfCm2: paraNumero(config.custoFilmeDtfCm2),
              custoPapelSubCm2: paraNumero(config.custoPapelSubCm2),
              custoTintaDtfCm2: paraNumero(config.custoTintaDtfCm2),
              custoTintaSubCm2: paraNumero(config.custoTintaSubCm2),
              custoPoAdesivoCm2: paraNumero(config.custoPoAdesivoCm2),
              maoDeObraPorPeca: paraNumero(config.maoDeObraPorPeca),
            }}
            margemPadrao={paraNumero(config.margemPadraoPct)}
          />
        )}
      </section>
    </div>
  );
}
