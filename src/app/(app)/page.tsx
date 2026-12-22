import Link from "next/link";
import { io } from "next/cache";
import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, margemEfetivaPct, paraNumero } from "@/lib/dominio";

function Cartao({
  titulo,
  valor,
  detalhe,
  href,
  alerta,
}: {
  titulo: string;
  valor: string;
  detalhe?: string;
  href?: string;
  alerta?: boolean;
}) {
  const corpo = (
    <div
      className={`rounded-xl bg-white p-4 ring-1 transition ${
        alerta ? "ring-amber-300" : "ring-slate-200"
      } ${href ? "hover:ring-marca-500" : ""}`}
    >
      <p className="text-sm text-slate-500">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
      {detalhe ? (
        <p className="mt-1 text-xs text-slate-500">{detalhe}</p>
      ) : null}
    </div>
  );

  return href ? <Link href={href}>{corpo}</Link> : corpo;
}

export default async function PainelPage() {
  const usuario = await exigirLogin();

  // Cache Components reusa HTML prerenderizado, entao ler a hora direto geraria
  // um painel com data congelada no build. `io()` marca o que vem depois como
  // valor de request: o mes e o "hoje" passam a ser os de quem abriu a tela.
  await io();

  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const [emProducao, atrasados, pedidosMes, insumosBaixos, blanksBaixos] =
    await Promise.all([
      prisma.pedido.count({
        where: { status: { in: ["CONFIRMADO", "EM_PRODUCAO"] } },
      }),
      prisma.pedido.count({
        where: {
          prazoEntrega: { lt: hoje },
          status: { in: ["CONFIRMADO", "EM_PRODUCAO", "PRONTO"] },
        },
      }),
      prisma.pedido.findMany({
        where: {
          dataPedido: { gte: inicioMes },
          status: { not: "CANCELADO" },
        },
        select: { valorTotal: true, custoTotal: true },
      }),
      // Comparar duas colunas entre si nao cabe no `where` do Prisma, e SQL
      // cru aqui ja custou um 500 em producao por causa do nome da coluna.
      // Sao poucas dezenas de linhas: filtrar em memoria e mais barato que
      // manter identificador escrito a mao.
      prisma.insumo.findMany({
        where: { ativo: true },
        select: { saldo: true, saldoMinimo: true },
      }),
      prisma.blank.findMany({
        where: { ativo: true },
        select: { qtdEstoque: true, estoqueMinimo: true },
      }),
    ]);

  const faturamento = pedidosMes.reduce(
    (s, p) => s + paraNumero(p.valorTotal),
    0,
  );
  const custo = pedidosMes.reduce((s, p) => s + paraNumero(p.custoTotal), 0);
  const margem = margemEfetivaPct(custo, faturamento);

  const nInsumos = insumosBaixos.filter(
    (i) => paraNumero(i.saldo) <= paraNumero(i.saldoMinimo),
  ).length;
  const nBlanks = blanksBaixos.filter(
    (b) => b.qtdEstoque <= b.estoqueMinimo,
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ola, {usuario.nome.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500">
          Resumo de {inicioMes.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Cartao
          titulo="Em produção"
          valor={String(emProducao)}
          detalhe="pedidos confirmados na oficina"
          href="/kanban"
        />
        <Cartao
          titulo="Prazo estourado"
          valor={String(atrasados)}
          detalhe="entrega vencida e ainda nao entregue"
          href="/pedidos?filtro=atrasados"
          alerta={atrasados > 0}
        />
        <Cartao
          titulo="Pedidos no mês"
          valor={String(pedidosMes.length)}
          href="/pedidos"
        />
        <Cartao
          titulo="Faturamento do mês"
          valor={formatarBRL(faturamento)}
          detalhe={`custo ${formatarBRL(custo)}`}
        />
        <Cartao
          titulo="Margem do mês"
          valor={faturamento > 0 ? `${margem.toFixed(1)}%` : "--"}
          detalhe="sobre o custo de producao"
          alerta={faturamento > 0 && margem < 50}
        />
        <Cartao
          titulo="Reposição"
          valor={String(nInsumos + nBlanks)}
          detalhe={`${nInsumos} insumos e ${nBlanks} pecas no minimo`}
          href={nInsumos >= nBlanks ? "/insumos" : "/blanks"}
          alerta={nInsumos + nBlanks > 0}
        />
      </div>
    </div>
  );
}
