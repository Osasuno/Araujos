"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirLogin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type EstadoTarefa = { erro?: string; ok?: string };

const COLUNAS = ["BACKLOG", "A_FAZER", "FAZENDO", "TRAVADA", "FEITA"] as const;
const PRIORIDADES = ["BAIXA", "MEDIA", "ALTA", "URGENTE"] as const;

const EsquemaCriar = z.object({
  titulo: z.string().trim().min(2, "Escreva um titulo."),
  descricao: z.string().trim().max(1000).optional(),
  prioridade: z.enum(PRIORIDADES),
  responsavelId: z.string(),
  prazo: z.string().trim(),
});

/**
 * Quadro livre: qualquer pessoa logada cria, move e edita card.
 * Diferente da producao, aqui nao ha etapa fisica nem papel restrito.
 */
export async function criarTarefa(
  _anterior: EstadoTarefa,
  formData: FormData,
): Promise<EstadoTarefa> {
  const usuario = await exigirLogin();

  const analise = EsquemaCriar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  // Card novo entra no topo do backlog, nao no fim: o que acabou de ser
  // combinado e o que ainda esta fresco na cabeca de quem anotou.
  const menor = await prisma.tarefa.aggregate({
    where: { coluna: "BACKLOG" },
    _min: { posicaoKanban: true },
  });

  await prisma.tarefa.create({
    data: {
      titulo: d.titulo,
      descricao: d.descricao || null,
      prioridade: d.prioridade,
      responsavelId: d.responsavelId || null,
      prazo: d.prazo ? new Date(d.prazo) : null,
      criadoPorId: usuario.id,
      coluna: "BACKLOG",
      posicaoKanban: (menor._min.posicaoKanban ?? 0) - 1,
    },
  });

  revalidatePath("/kanban");
  return { ok: `"${d.titulo}" adicionada ao backlog.` };
}

const EsquemaMover = z.object({
  id: z.uuid(),
  coluna: z.enum(COLUNAS),
  posicao: z.number().int(),
});

export async function moverTarefa(entrada: {
  id: string;
  coluna: (typeof COLUNAS)[number];
  posicao: number;
}) {
  await exigirLogin();
  const d = EsquemaMover.parse(entrada);

  await prisma.tarefa.update({
    where: { id: d.id },
    data: {
      coluna: d.coluna,
      posicaoKanban: d.posicao,
      // Sair de FEITA reabre a tarefa: a data de conclusao precisa cair junto,
      // senao o historico passa a mentir.
      concluidaEm: d.coluna === "FEITA" ? new Date() : null,
    },
  });

  revalidatePath("/kanban");
}

const EsquemaEditar = z.object({
  id: z.uuid(),
  titulo: z.string().trim().min(2, "Escreva um titulo."),
  descricao: z.string().trim().max(1000).optional(),
  prioridade: z.enum(PRIORIDADES),
  responsavelId: z.string(),
  prazo: z.string().trim(),
});

export async function editarTarefa(
  _anterior: EstadoTarefa,
  formData: FormData,
): Promise<EstadoTarefa> {
  await exigirLogin();

  const analise = EsquemaEditar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  await prisma.tarefa.update({
    where: { id: d.id },
    data: {
      titulo: d.titulo,
      descricao: d.descricao || null,
      prioridade: d.prioridade,
      responsavelId: d.responsavelId || null,
      prazo: d.prazo ? new Date(d.prazo) : null,
    },
  });

  revalidatePath("/kanban");
  return { ok: "Card atualizado." };
}

export async function excluirTarefa(formData: FormData) {
  await exigirLogin();
  const id = z.uuid().parse(formData.get("id"));

  await prisma.tarefa.delete({ where: { id } });
  revalidatePath("/kanban");
}
