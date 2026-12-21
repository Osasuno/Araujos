import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Quadro, type CardOP } from "./quadro";
import { QuadroTarefas, type CardTarefa } from "./quadro-tarefas";

export default async function KanbanPage() {
  const usuario = await exigirLogin();

  const [ordens, tarefas, pessoas] = await Promise.all([
    prisma.ordemProducao.findMany({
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
            itens: { select: { quantidade: true, tecnica: true } },
          },
        },
        responsavel: { select: { nome: true } },
      },
    }),
    prisma.tarefa.findMany({
      orderBy: [{ posicaoKanban: "asc" }, { criadoEm: "desc" }],
      select: {
        id: true,
        titulo: true,
        descricao: true,
        coluna: true,
        prioridade: true,
        prazo: true,
        responsavelId: true,
        responsavel: { select: { nome: true } },
      },
    }),
    prisma.usuario.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  // Decimal e Date nao atravessam a fronteira server/client: converter aqui.
  const cardsProducao: CardOP[] = ordens.map((o) => ({
    id: o.id,
    etapa: o.etapa,
    numero: o.pedido.numero,
    cliente: o.pedido.cliente.nome,
    pecas: o.pedido.itens.reduce((s, i) => s + i.quantidade, 0),
    tecnicas: [...new Set(o.pedido.itens.map((i) => i.tecnica))],
    prazo: o.pedido.prazoEntrega?.toISOString() ?? null,
    responsavel: o.responsavel?.nome ?? null,
  }));

  const cardsTarefa: CardTarefa[] = tarefas.map((t) => ({
    id: t.id,
    titulo: t.titulo,
    descricao: t.descricao,
    coluna: t.coluna,
    prioridade: t.prioridade,
    prazo: t.prazo?.toISOString() ?? null,
    responsavelId: t.responsavelId,
    responsavel: t.responsavel?.nome ?? null,
  }));

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div>
          <h1 className="text-2xl font-semibold">Producao</h1>
          <p className="text-sm text-slate-500">
            Alimentado por pedido. Arraste o card para mudar a etapa; o status
            do pedido acompanha.
          </p>
        </div>
        <Quadro cards={cardsProducao} />
      </section>

      <hr className="border-slate-200" />

      <QuadroTarefas
        cards={cardsTarefa}
        pessoas={pessoas}
        usuarioId={usuario.id}
      />
    </div>
  );
}
