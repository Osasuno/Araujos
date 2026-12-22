"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";

export type EstadoInsumo = { erro?: string; ok?: string };

const TIPOS = [
  "FILME_DTF",
  "PO_ADESIVO",
  "PAPEL_SUBLIMATICO",
  "TINTA",
  "EMBALAGEM",
  "OUTRO",
] as const;

const EsquemaBase = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  tipo: z.enum(TIPOS),
  unidade: z.string().trim().min(1, "Informe a unidade."),
  custoUnit: z.coerce.number().min(0, "Custo nao pode ser negativo."),
  saldo: z.coerce.number().min(0),
  saldoMinimo: z.coerce.number().min(0),
  fornecedor: z.string().trim().max(120).optional(),
});

function dadosDe(d: z.infer<typeof EsquemaBase>) {
  return {
    nome: d.nome,
    tipo: d.tipo,
    unidade: d.unidade,
    // 6 casas: filme e papel custam fracao de centavo por cm2
    custoUnit: d.custoUnit.toFixed(6),
    saldo: d.saldo.toFixed(3),
    saldoMinimo: d.saldoMinimo.toFixed(3),
    fornecedor: d.fornecedor || null,
  };
}

export async function criarInsumo(
  _anterior: EstadoInsumo,
  formData: FormData,
): Promise<EstadoInsumo> {
  await exigirPapel("DONO", "ESTAMPADOR");

  const analise = EsquemaBase.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  const existente = await prisma.insumo.findFirst({
    where: { nome: d.nome },
    select: { id: true },
  });
  if (existente) {
    return { erro: `Já existe um insumo chamado "${d.nome}".` };
  }

  await prisma.insumo.create({ data: dadosDe(d) });

  revalidatePath("/insumos");
  return { ok: `${d.nome} cadastrado.` };
}

const EsquemaEditar = EsquemaBase.extend({ id: z.uuid() });

export async function editarInsumo(
  _anterior: EstadoInsumo,
  formData: FormData,
): Promise<EstadoInsumo> {
  await exigirPapel("DONO", "ESTAMPADOR");

  const analise = EsquemaEditar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const { id, ...resto } = analise.data;

  const colidindo = await prisma.insumo.findFirst({
    where: { nome: resto.nome, id: { not: id } },
    select: { id: true },
  });
  if (colidindo) {
    return { erro: `Já existe outro insumo chamado "${resto.nome}".` };
  }

  await prisma.insumo.update({
    where: { id },
    data: dadosDe(analise.data),
  });

  revalidatePath("/insumos");
  revalidatePath(`/insumos/${id}`);
  return { ok: "Insumo atualizado." };
}

const EsquemaEntrada = z.object({
  insumoId: z.uuid(),
  quantidade: z.coerce.number().positive("Quantidade deve ser maior que zero."),
});

/** Entrada de compra: soma no saldo e registra o movimento para auditoria. */
export async function registrarEntrada(formData: FormData) {
  const usuario = await exigirPapel("DONO", "ESTAMPADOR");

  const { insumoId, quantidade } = EsquemaEntrada.parse(
    Object.fromEntries(formData),
  );

  const insumo = await prisma.insumo.findUniqueOrThrow({
    where: { id: insumoId },
    select: { custoUnit: true },
  });

  const custoTotal = paraNumero(insumo.custoUnit) * quantidade;

  await prisma.$transaction([
    prisma.insumo.update({
      where: { id: insumoId },
      data: { saldo: { increment: quantidade } },
    }),
    prisma.movimentoInsumo.create({
      data: {
        insumoId,
        tipo: "ENTRADA",
        quantidade: String(quantidade),
        custoTotal: custoTotal.toFixed(2),
        criadoPorId: usuario.id,
        observacoes: "Entrada manual",
      },
    }),
  ]);

  revalidatePath("/insumos");
  revalidatePath("/");
}

/**
 * Liga/desliga o insumo. Nao existe exclusao: MovimentoInsumo referencia com
 * onDelete Restrict, entao apagar apagaria o rastro de compra.
 */
export async function alternarAtivoInsumo(formData: FormData) {
  await exigirPapel("DONO", "ESTAMPADOR");

  const id = z.uuid().parse(formData.get("id"));
  const atual = await prisma.insumo.findUniqueOrThrow({
    where: { id },
    select: { ativo: true },
  });

  await prisma.insumo.update({ where: { id }, data: { ativo: !atual.ativo } });
  revalidatePath("/insumos");
}
