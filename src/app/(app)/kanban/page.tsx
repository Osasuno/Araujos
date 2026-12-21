import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Quadro, type CardOP } from "./quadro";


export default async function KanbanPage() {
  await exigirLogin();

  const ordens = await prisma.ordemProducao.findMany({
    where: { pedido: { status: { not: "CANCELADO" } } },
    orderBy: [{ posicaoKanban: "asc" }, { criadoEm: "asc" }],
    select: {
      id: true,
      etapa: true,
      posicaoKanban: true,
      pedido: {
        select: {
          numero: true,
          prazoEntrega: true,
          cliente: { select: { nome: true } },
          itens: {
            select: { quantidade: true, tecnica: true },
          },
        },
      },
      responsavel: { select: { nome: true } },
    },
  });

  // Decimal e Date nao atravessam a fronteira server/client: converter aqui.
  const cards: CardOP[] = ordens.map((o) => ({
    id: o.id,
    etapa: o.etapa,
    numero: o.pedido.numero,
    cliente: o.pedido.cliente.nome,
    pecas: o.pedido.itens.reduce((s, i) => s + i.quantidade, 0),
    tecnicas: [...new Set(o.pedido.itens.map((i) => i.tecnica))],
    prazo: o.pedido.prazoEntrega?.toISOString() ?? null,
    responsavel: o.responsavel?.nome ?? null,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Producao</h1>
        <p className="text-sm text-slate-500">
          Arraste o card para mudar a etapa. O status do pedido acompanha.
        </p>
      </div>
      <Quadro cards={cards} />
    </div>
  );
}
