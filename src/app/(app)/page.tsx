import Link from "next/link";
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
      prisma.$queryRaw<{ n: bigint }[]>`
        select count(*)::bigint as n from insumo
        where ativo = true and saldo <= saldo_minimo
      `,
      prisma.$queryRaw<{ n: bigint }[]>`
        select count(*)::bigint as n from blank
        where ativo = true and "qtdEstoque" <= "estoqueMinimo"
      `,
    ]);

  const faturamento = pedidosMes.reduce(
    (s, p) => s + paraNumero(p.valorTotal),
    0,
  );
  const custo = pedidosMes.reduce((s, p) => s + paraNumero(p.custoTotal), 0);
  const margem = margemEfetivaPct(custo, faturamento);

  const nInsumos = Number(insumosBaixos[0]?.n ?? 0);
  const nBlanks = Number(blanksBaixos[0]?.n ?? 0);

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
          titulo="Em producao"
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
          titulo="Pedidos no mes"
          valor={String(pedidosMes.length)}
          href="/pedidos"
        />
        <Cartao
          titulo="Faturamento do mes"
          valor={formatarBRL(faturamento)}
          detalhe={`custo ${formatarBRL(custo)}`}
        />
        <Cartao
          titulo="Margem do mes"
          valor={faturamento > 0 ? `${margem.toFixed(1)}%` : "--"}
          detalhe="sobre o custo de producao"
          alerta={faturamento > 0 && margem < 50}
        />
        <Cartao
          titulo="Reposicao"
          valor={String(nInsumos + nBlanks)}
          detalhe={`${nInsumos} insumos e ${nBlanks} pecas no minimo`}
          href={nInsumos >= nBlanks ? "/insumos" : "/blanks"}
          alerta={nInsumos + nBlanks > 0}
        />
      </div>
    </div>
  );
}
