"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type EstadoBlank = { erro?: string; ok?: string };

const EsquemaBase = z.object({
  modelo: z.string().trim().min(2, "Informe o modelo."),
  composicao: z.string().trim().min(2, "Informe a composicao."),
  percentualPoliester: z.coerce
    .number()
    .int()
    .min(0, "Percentual entre 0 e 100.")
    .max(100, "Percentual entre 0 e 100."),
  cor: z.string().trim().min(2, "Informe a cor."),
  corClara: z.coerce.boolean(),
  tamanho: z.string().trim().min(1, "Informe o tamanho."),
  custoUnit: z.coerce.number().min(0, "Custo nao pode ser negativo."),
  fornecedor: z.string().trim().max(120).optional(),
  qtdEstoque: z.coerce.number().int().min(0),
  estoqueMinimo: z.coerce.number().int().min(0),
});

function dadosDe(d: z.infer<typeof EsquemaBase>) {
  return {
    modelo: d.modelo,
    composicao: d.composicao,
    percentualPoliester: d.percentualPoliester,
    cor: d.cor,
    corClara: d.corClara,
    tamanho: d.tamanho,
    custoUnit: d.custoUnit.toFixed(2),
    fornecedor: d.fornecedor || null,
    qtdEstoque: d.qtdEstoque,
    estoqueMinimo: d.estoqueMinimo,
  };
}

/**
 * Cria uma peca. O trio modelo+cor+tamanho e unico: cada tamanho de cada cor
 * e uma linha propria, porque o custo e o estoque mudam entre eles.
 */
export async function criarBlank(
  _anterior: EstadoBlank,
  formData: FormData,
): Promise<EstadoBlank> {
  await exigirPapel("DONO", "ESTAMPADOR");

  const analise = EsquemaBase.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  const existente = await prisma.blank.findUnique({
    where: {
      modelo_cor_tamanho: { modelo: d.modelo, cor: d.cor, tamanho: d.tamanho },
    },
    select: { id: true, ativo: true },
  });

  if (existente) {
    return {
      erro: existente.ativo
        ? `Ja existe "${d.modelo} / ${d.cor} / ${d.tamanho}". Edite a peca em vez de duplicar.`
        : `"${d.modelo} / ${d.cor} / ${d.tamanho}" existe mas esta inativa. Reative na lista.`,
    };
  }

  await prisma.blank.create({ data: dadosDe(d) });

  revalidatePath("/blanks");
  revalidatePath("/pedidos/novo");
  return { ok: `${d.modelo} / ${d.cor} / ${d.tamanho} cadastrada.` };
}

const EsquemaEditar = EsquemaBase.extend({ id: z.uuid() });

/**
 * Edita a peca, inclusive modelo/cor/tamanho.
 *
 * Mudar esses tres nao reescreve pedido antigo: ItemPedido guarda o custo
 * praticado no fechamento (`custoUnit`), entao historico e margem continuam
 * corretos mesmo se a peca for renomeada ou reprecificada depois.
 */
export async function editarBlank(
  _anterior: EstadoBlank,
  formData: FormData,
): Promise<EstadoBlank> {
  await exigirPapel("DONO", "ESTAMPADOR");

  const analise = EsquemaEditar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const { id, ...resto } = analise.data;

  const colidindo = await prisma.blank.findUnique({
    where: {
      modelo_cor_tamanho: {
        modelo: resto.modelo,
        cor: resto.cor,
        tamanho: resto.tamanho,
      },
    },
    select: { id: true },
  });

  if (colidindo && colidindo.id !== id) {
    return {
      erro: `Ja existe outra peca "${resto.modelo} / ${resto.cor} / ${resto.tamanho}".`,
    };
  }

  await prisma.blank.update({ where: { id }, data: dadosDe(analise.data) });

  revalidatePath("/blanks");
  revalidatePath(`/blanks/${id}`);
  revalidatePath("/pedidos/novo");
  return { ok: "Peca atualizada." };
}

/**
 * Liga/desliga a peca. Nao existe exclusao: ItemPedido referencia blank com
 * onDelete Restrict, entao apagar quebraria pedido antigo. Inativar some da
 * lista de novos pedidos e preserva o historico.
 */
export async function alternarAtivoBlank(formData: FormData) {
  await exigirPapel("DONO", "ESTAMPADOR");

  const id = z.uuid().parse(formData.get("id"));
  const atual = await prisma.blank.findUniqueOrThrow({
    where: { id },
    select: { ativo: true },
  });

  await prisma.blank.update({ where: { id }, data: { ativo: !atual.ativo } });

  revalidatePath("/blanks");
  revalidatePath("/pedidos/novo");
}

export async function voltarParaBlanks() {
  redirect("/blanks");
}
