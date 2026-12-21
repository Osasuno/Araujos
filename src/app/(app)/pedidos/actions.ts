"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calcularCustoItem,
  paraNumero,
  validarTecnicaBlank,
  type TaxasCusto,
} from "@/lib/dominio";

export type EstadoPedido = { erro?: string };

const EsquemaItem = z.object({
  arteId: z.uuid("Selecione a arte."),
  blankId: z.uuid("Selecione a peca."),
  tecnica: z.enum(["DTF", "SUBLIMACAO"]),
  posicao: z.enum([
    "FRENTE",
    "COSTAS",
    "FRENTE_E_COSTAS",
    "MANGA",
    "BOLSO",
    "BARRA",
    "PERSONALIZADA",
  ]),
  quantidade: z.coerce.number().int().positive("Quantidade minima 1."),
  larguraEstampaCm: z.coerce.number().positive("Informe a largura."),
  alturaEstampaCm: z.coerce.number().positive("Informe a altura."),
  precoUnit: z.coerce.number().min(0, "Preco nao pode ser negativo."),
});

const EsquemaPedido = z.object({
  clienteId: z.uuid("Selecione o cliente."),
  canal: z.enum([
    "INSTAGRAM",
    "WHATSAPP",
    "LOJA_VIRTUAL",
    "MARKETPLACE",
    "ATACADO",
    "PRESENCIAL",
    "INDICACAO",
  ]),
  prazoEntrega: z.string().trim(),
  formaPagamento: z.enum([
    "PIX",
    "DINHEIRO",
    "CARTAO_CREDITO",
    "CARTAO_DEBITO",
    "BOLETO",
    "TRANSFERENCIA",
  ]),
  desconto: z.coerce.number().min(0).default(0),
  observacoes: z.string().trim().max(500).optional(),
  itens: z.array(EsquemaItem).min(1, "Adicione ao menos um item."),
});

export async function criarPedido(
  _anterior: EstadoPedido,
  formData: FormData,
): Promise<EstadoPedido> {
  await exigirPapel("DONO", "MARKETING");

  let bruto: unknown;
  try {
    bruto = {
      ...Object.fromEntries(formData),
      itens: JSON.parse(String(formData.get("itens") ?? "[]")),
    };
  } catch {
    return { erro: "Itens em formato invalido." };
  }

  const analise = EsquemaPedido.safeParse(bruto);
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  const [config, blanks, artes] = await Promise.all([
    prisma.configuracaoCusto.findUnique({ where: { id: 1 } }),
    prisma.blank.findMany({
      where: { id: { in: d.itens.map((i) => i.blankId) } },
    }),
    prisma.arte.findMany({
      where: { id: { in: d.itens.map((i) => i.arteId) } },
      select: { id: true, nome: true, status: true, tecnicasCompativeis: true },
    }),
  ]);

  if (!config) return { erro: "Configure as taxas de custo antes." };

  const taxas: TaxasCusto = {
    custoFilmeDtfCm2: paraNumero(config.custoFilmeDtfCm2),
    custoPapelSubCm2: paraNumero(config.custoPapelSubCm2),
    custoTintaDtfCm2: paraNumero(config.custoTintaDtfCm2),
    custoTintaSubCm2: paraNumero(config.custoTintaSubCm2),
    custoPoAdesivoCm2: paraNumero(config.custoPoAdesivoCm2),
    maoDeObraPorPeca: paraNumero(config.maoDeObraPorPeca),
  };

  // O preco vem do browser e nao e confiavel; o custo e sempre recalculado aqui.
  const itensCalculados = [];
  for (const [indice, item] of d.itens.entries()) {
    const blank = blanks.find((b) => b.id === item.blankId);
    const arte = artes.find((a) => a.id === item.arteId);

    if (!blank) return { erro: `Item ${indice + 1}: peca nao encontrada.` };
    if (!arte) return { erro: `Item ${indice + 1}: arte nao encontrada.` };

    const impedimentos = validarTecnicaBlank(item.tecnica, {
      modelo: blank.modelo,
      composicao: blank.composicao,
      percentualPoliester: blank.percentualPoliester,
      cor: blank.cor,
      corClara: blank.corClara,
    });
    if (impedimentos.length > 0) {
      return { erro: `Item ${indice + 1}: ${impedimentos[0]}` };
    }

    if (!arte.tecnicasCompativeis.includes(item.tecnica)) {
      return {
        erro: `Item ${indice + 1}: a arte "${arte.nome}" nao esta marcada como compativel com ${item.tecnica}.`,
      };
    }

    const custo = calcularCustoItem({
      tecnica: item.tecnica,
      custoBlank: paraNumero(blank.custoUnit),
      larguraEstampaCm: item.larguraEstampaCm,
      alturaEstampaCm: item.alturaEstampaCm,
      taxas,
    });

    itensCalculados.push({
      arteId: item.arteId,
      blankId: item.blankId,
      tecnica: item.tecnica,
      posicao: item.posicao,
      quantidade: item.quantidade,
      larguraEstampaCm: item.larguraEstampaCm.toFixed(2),
      alturaEstampaCm: item.alturaEstampaCm.toFixed(2),
      precoUnit: item.precoUnit.toFixed(2),
      custoUnit: custo.total.toFixed(2),
      _total: item.precoUnit * item.quantidade,
      _custo: custo.total * item.quantidade,
    });
  }

  const bruto_ = itensCalculados.reduce((s, i) => s + i._total, 0);
  const valorTotal = Math.max(0, bruto_ - d.desconto);
  const custoTotal = itensCalculados.reduce((s, i) => s + i._custo, 0);

  // Arte pendente trava a OP na primeira coluna: o estampador nao pode comecar.
  const todasAprovadas = artes.every((a) => a.status === "APROVADA");

  const pedido = await prisma.pedido.create({
    data: {
      clienteId: d.clienteId,
      canal: d.canal,
      status: "CONFIRMADO",
      prazoEntrega: d.prazoEntrega ? new Date(d.prazoEntrega) : null,
      formaPagamento: d.formaPagamento,
      desconto: d.desconto.toFixed(2),
      valorTotal: valorTotal.toFixed(2),
      custoTotal: custoTotal.toFixed(2),
      observacoes: d.observacoes || null,
      itens: {
        create: itensCalculados.map(({ _total, _custo, ...resto }) => {
          void _total;
          void _custo;
          return resto;
        }),
      },
      ordens: {
        create: {
          etapa: todasAprovadas ? "ARTE_APROVADA" : "AGUARDANDO_ARTE",
        },
      },
    },
    select: { numero: true },
  });

  revalidatePath("/pedidos");
  revalidatePath("/kanban");
  revalidatePath("/");

  redirect(`/pedidos?novo=${pedido.numero}`);
}
