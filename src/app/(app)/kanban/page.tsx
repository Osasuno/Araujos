import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";
import {
  arteEhVisualizavel,
  extensaoArte,
  urlsAssinadasArtes,
} from "@/lib/supabase/admin";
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
        observacoes: true,
        pedido: {
          select: {
            id: true,
            numero: true,
            prazoEntrega: true,
            observacoes: true,
            cliente: { select: { nome: true, telefone: true } },
            itens: {
              orderBy: { id: "asc" },
              select: {
                id: true,
                tecnica: true,
                posicao: true,
                quantidade: true,
                larguraEstampaCm: true,
                alturaEstampaCm: true,
                arte: {
                  select: {
                    nome: true,
                    arquivoPath: true,
                    arquivoNome: true,
                    status: true,
                  },
                },
                blank: {
                  select: { modelo: true, cor: true, tamanho: true },
                },
              },
            },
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

  // Uma chamada so para todas as artes do quadro, em vez de uma por card.
  const urls = await urlsAssinadasArtes(
    ordens.flatMap((o) => o.pedido.itens.map((i) => i.arte.arquivoPath)),
  );

  // Decimal e Date nao atravessam a fronteira server/client: converter aqui.
  const cardsProducao: CardOP[] = ordens.map((o) => ({
    id: o.id,
    etapa: o.etapa,
    pedidoId: o.pedido.id,
    numero: o.pedido.numero,
    cliente: o.pedido.cliente.nome,
    telefone: o.pedido.cliente.telefone,
    prazo: o.pedido.prazoEntrega?.toISOString() ?? null,
    responsavel: o.responsavel?.nome ?? null,
    observacoes: o.pedido.observacoes ?? o.observacoes,
    pecas: o.pedido.itens.reduce((s, i) => s + i.quantidade, 0),
    itens: o.pedido.itens.map((i) => ({
      id: i.id,
      arteNome: i.arte.nome,
      arteStatus: i.arte.status,
      arteUrl: urls.get(i.arte.arquivoPath) ?? null,
      arteVisualizavel: arteEhVisualizavel(i.arte.arquivoNome),
      arteExtensao: extensaoArte(i.arte.arquivoNome),
      produto: `${i.blank.modelo} · ${i.blank.cor} · ${i.blank.tamanho}`,
      tecnica: i.tecnica,
      posicao: i.posicao,
      quantidade: i.quantidade,
      medida: `${paraNumero(i.larguraEstampaCm).toFixed(1)} x ${paraNumero(i.alturaEstampaCm).toFixed(1)} cm`,
    })),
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
            Alimentado por pedido. Arraste para mudar a etapa; o status do
            pedido acompanha. Toque em expandir para ver a arte e todos os itens.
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
