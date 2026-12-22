import Link from "next/link";
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, margemEfetivaPct, paraNumero } from "@/lib/dominio";
import { contem, filtroDe, termoDe } from "@/lib/busca";
import { Alerta, Tabela, Titulo, Vazio } from "@/components/ui";
import { Busca, FiltroSelecao } from "@/components/busca";

const TOM_STATUS: Record<string, string> = {
  ORCAMENTO: "bg-slate-100 text-slate-600",
  CONFIRMADO: "bg-marca-50 text-marca-700",
  EM_PRODUCAO: "bg-amber-50 text-amber-700",
  PRONTO: "bg-teal-50 text-teal-700",
  ENTREGUE: "bg-emerald-50 text-emerald-700",
  CANCELADO: "bg-red-50 text-red-700",
};

const ROTULO_STATUS: Record<string, string> = {
  ORCAMENTO: "Orcamento",
  CONFIRMADO: "Confirmado",
  EM_PRODUCAO: "Em producao",
  PRONTO: "Pronto",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};

const STATUS = [
  "ORCAMENTO",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "ENTREGUE",
  "CANCELADO",
] as const;

export default async function PedidosPage({
  searchParams,
}: PageProps<"/pedidos">) {
  await exigirLogin();
  const params = await searchParams;

  const termo = termoDe(params.q);
  const status = filtroDe(params.status, STATUS);
  const filtro = typeof params.filtro === "string" ? params.filtro : null;
  const novo = typeof params.novo === "string" ? params.novo : null;

  // Sem io(), "atrasado" seria calculado contra a data do build.
  await io();

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const where: Prisma.PedidoWhereInput = {};

  if (filtro === "atrasados") {
    where.prazoEntrega = { lt: hoje };
    where.status = { in: ["CONFIRMADO", "EM_PRODUCAO", "PRONTO"] };
  } else if (status) {
    where.status = status;
  }

  if (termo) {
    // Termo numerico tambem procura pelo numero do pedido, que e como o
    // cliente se refere a ele no WhatsApp.
    const numero = Number(termo.replace(/\D/g, ""));
    where.OR = [
      { cliente: { nome: contem(termo) } },
      { observacoes: contem(termo) },
      ...(Number.isFinite(numero) && numero > 0 ? [{ numero }] : []),
    ];
  }

  const pedidos = await prisma.pedido.findMany({
    where,
    orderBy: { numero: "desc" },
    take: 100,
    select: {
      id: true,
      numero: true,
      status: true,
      dataPedido: true,
      prazoEntrega: true,
      valorTotal: true,
      custoTotal: true,
      cliente: { select: { nome: true } },
      itens: { select: { quantidade: true } },
    },
  });

  const filtrando = Boolean(termo || status || filtro);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Titulo
        descricao="Toda peça nasce aqui. Confirmar o pedido já cria o card na produção."
        acao={
          <Link
            href="/pedidos/novo"
            className="rounded-lg bg-marca-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-marca-700"
          >
            Novo pedido
          </Link>
        }
      >
        Pedidos
      </Titulo>

      {novo ? (
        <Alerta tom="ok">
          Pedido #{novo} criado e enviado para a producao.
        </Alerta>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Busca placeholder="Número, cliente ou observação" rotulo="Buscar pedido" />
        <FiltroSelecao
          parametro="status"
          rotulo="Filtrar por status"
          opcoes={[
            { valor: "", rotulo: "Todos os status" },
            ...STATUS.map((s) => ({ valor: s, rotulo: ROTULO_STATUS[s] })),
          ]}
        />
        {filtrando ? (
          <Link
            href="/pedidos"
            className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
          >
            limpar filtros
          </Link>
        ) : null}
      </div>

      {filtro === "atrasados" ? (
        <Alerta tom="aviso">Mostrando só pedidos com prazo vencido.</Alerta>
      ) : null}

      {pedidos.length === 0 ? (
        <Vazio criatura="dragao">
          {filtrando
            ? "Nenhum pedido encontrado com esses filtros."
            : "Nenhum pedido ainda. Use o botao acima para registrar a primeira encomenda."}
        </Vazio>
      ) : (
        <Tabela
          colunas={["#", "Cliente", "Pecas", "Prazo", "Valor", "Margem", "Status"]}
        >
          {pedidos.map((p) => {
            const valor = paraNumero(p.valorTotal);
            const custo = paraNumero(p.custoTotal);
            const margem = margemEfetivaPct(custo, valor);
            const atrasado =
              p.prazoEntrega &&
              p.prazoEntrega < hoje &&
              !["ENTREGUE", "CANCELADO"].includes(p.status);

            return (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-semibold tabular-nums">
                  <Link
                    href={`/pedidos/${p.id}`}
                    className="text-marca-700 hover:underline"
                  >
                    {p.numero}
                  </Link>
                </td>
                <td className="px-4 py-2">{p.cliente.nome}</td>
                <td className="px-4 py-2 tabular-nums text-slate-600">
                  {p.itens.reduce((s, i) => s + i.quantidade, 0)}
                </td>
                <td className="px-4 py-2 text-slate-600">
                  {p.prazoEntrega ? (
                    <span className={atrasado ? "font-medium text-red-600" : ""}>
                      {p.prazoEntrega.toLocaleDateString("pt-BR")}
                    </span>
                  ) : (
                    "--"
                  )}
                </td>
                <td className="px-4 py-2 tabular-nums">{formatarBRL(valor)}</td>
                <td className="px-4 py-2 tabular-nums">
                  <span
                    className={
                      custo > 0 && margem < 50
                        ? "text-amber-700"
                        : "text-slate-600"
                    }
                  >
                    {custo > 0 ? `${margem.toFixed(0)}%` : "--"}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${TOM_STATUS[p.status]}`}
                  >
                    {ROTULO_STATUS[p.status]}
                  </span>
                </td>
              </tr>
            );
          })}
        </Tabela>
      )}
    </div>
  );
}
