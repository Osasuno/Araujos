"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { EtapaProducao } from "@/generated/prisma/enums";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calcularCustoItem,
  paraNumero,
  validarTecnicaBlank,
  type TaxasCusto,
} from "@/lib/dominio";
import { statusDoPedidoPara } from "@/lib/kanban";

export type EstadoPedido = { erro?: string; ok?: string };

const CANAIS = [
  "INSTAGRAM",
  "WHATSAPP",
  "LOJA_VIRTUAL",
  "MARKETPLACE",
  "ATACADO",
  "PRESENCIAL",
  "INDICACAO",
] as const;

const PAGAMENTOS = [
  "PIX",
  "DINHEIRO",
  "CARTAO_CREDITO",
  "CARTAO_DEBITO",
  "BOLETO",
  "TRANSFERENCIA",
] as const;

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

type ItemEntrada = z.infer<typeof EsquemaItem>;

/**
 * Etapas em que o pedido ainda nao entrou na maquina. Depois de IMPRESSAO o
 * filme ou o papel ja foi consumido, entao mexer nos itens deixaria o custo
 * gravado mentindo sobre o material que saiu do estoque.
 */
const ETAPAS_EDITAVEIS: EtapaProducao[] = ["AGUARDANDO_ARTE", "ARTE_APROVADA"];

async function carregarTaxas(): Promise<TaxasCusto | null> {
  const config = await prisma.configuracaoCusto.findUnique({ where: { id: 1 } });
  if (!config) return null;

  return {
    custoFilmeDtfCm2: paraNumero(config.custoFilmeDtfCm2),
    custoPapelSubCm2: paraNumero(config.custoPapelSubCm2),
    custoTintaDtfCm2: paraNumero(config.custoTintaDtfCm2),
    custoTintaSubCm2: paraNumero(config.custoTintaSubCm2),
    custoPoAdesivoCm2: paraNumero(config.custoPoAdesivoCm2),
    maoDeObraPorPeca: paraNumero(config.maoDeObraPorPeca),
  };
}

type ItemPronto = {
  arteId: string;
  blankId: string;
  tecnica: "DTF" | "SUBLIMACAO";
  posicao: ItemEntrada["posicao"];
  quantidade: number;
  larguraEstampaCm: string;
  alturaEstampaCm: string;
  precoUnit: string;
  custoUnit: string;
};

/**
 * Valida e precifica os itens no servidor.
 *
 * O preco unitario vem do formulario porque e decisao comercial. O custo nunca:
 * e sempre recalculado aqui a partir da area da estampa, do custo da peca e das
 * taxas. Server Action e um endpoint POST publico, entao numero vindo do
 * browser nao e confiavel.
 */
async function prepararItens(
  itens: ItemEntrada[],
  taxas: TaxasCusto,
): Promise<
  | { erro: string }
  | { itens: ItemPronto[]; bruto: number; custo: number; todasAprovadas: boolean }
> {
  const [blanks, artes] = await Promise.all([
    prisma.blank.findMany({ where: { id: { in: itens.map((i) => i.blankId) } } }),
    prisma.arte.findMany({
      where: { id: { in: itens.map((i) => i.arteId) } },
      select: { id: true, nome: true, status: true, tecnicasCompativeis: true },
    }),
  ]);

  const prontos: ItemPronto[] = [];
  let bruto = 0;
  let custo = 0;

  for (const [indice, item] of itens.entries()) {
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

    const detalhe = calcularCustoItem({
      tecnica: item.tecnica,
      custoBlank: paraNumero(blank.custoUnit),
      larguraEstampaCm: item.larguraEstampaCm,
      alturaEstampaCm: item.alturaEstampaCm,
      taxas,
    });

    bruto += item.precoUnit * item.quantidade;
    custo += detalhe.total * item.quantidade;

    prontos.push({
      arteId: item.arteId,
      blankId: item.blankId,
      tecnica: item.tecnica,
      posicao: item.posicao,
      quantidade: item.quantidade,
      larguraEstampaCm: item.larguraEstampaCm.toFixed(2),
      alturaEstampaCm: item.alturaEstampaCm.toFixed(2),
      precoUnit: item.precoUnit.toFixed(2),
      custoUnit: detalhe.total.toFixed(2),
    });
  }

  return {
    itens: prontos,
    bruto,
    custo,
    // Arte pendente trava a OP na primeira coluna: o estampador nao pode comecar.
    todasAprovadas: artes.every((a) => a.status === "APROVADA"),
  };
}

function lerItens(formData: FormData): ItemEntrada[] | null {
  try {
    const cru = JSON.parse(String(formData.get("itens") ?? "[]"));
    const analise = z.array(EsquemaItem).min(1).safeParse(cru);
    return analise.success ? analise.data : null;
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------- criar

const EsquemaCriar = z.object({
  clienteId: z.uuid("Selecione o cliente."),
  canal: z.enum(CANAIS),
  prazoEntrega: z.string().trim(),
  formaPagamento: z.enum(PAGAMENTOS),
  desconto: z.coerce.number().min(0).default(0),
  observacoes: z.string().trim().max(500).optional(),
});

export async function criarPedido(
  _anterior: EstadoPedido,
  formData: FormData,
): Promise<EstadoPedido> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaCriar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const itens = lerItens(formData);
  if (!itens) return { erro: "Adicione ao menos um item valido." };

  const taxas = await carregarTaxas();
  if (!taxas) return { erro: "Configure as taxas de custo antes." };

  const resultado = await prepararItens(itens, taxas);
  if ("erro" in resultado) return { erro: resultado.erro };

  const d = analise.data;
  const valorTotal = Math.max(0, resultado.bruto - d.desconto);

  const pedido = await prisma.pedido.create({
    data: {
      clienteId: d.clienteId,
      canal: d.canal,
      status: "CONFIRMADO",
      prazoEntrega: d.prazoEntrega ? new Date(d.prazoEntrega) : null,
      formaPagamento: d.formaPagamento,
      desconto: d.desconto.toFixed(2),
      valorTotal: valorTotal.toFixed(2),
      custoTotal: resultado.custo.toFixed(2),
      observacoes: d.observacoes || null,
      itens: { create: resultado.itens },
      ordens: {
        create: {
          etapa: resultado.todasAprovadas ? "ARTE_APROVADA" : "AGUARDANDO_ARTE",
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

// ---------------------------------------------------------------- editar

const EsquemaEditar = z.object({
  id: z.uuid(),
  canal: z.enum(CANAIS),
  prazoEntrega: z.string().trim(),
  formaPagamento: z.enum(PAGAMENTOS),
  pago: z.coerce.boolean(),
  desconto: z.coerce.number().min(0),
  tipoNota: z.union([z.enum(["NFE", "NFSE"]), z.literal("")]),
  nfNumero: z.string().trim().max(40).optional(),
  nfUrl: z.union([z.url("Link da nota invalido."), z.literal("")]),
  observacoes: z.string().trim().max(500).optional(),
});

/**
 * Campos que podem mudar em qualquer etapa: prazo, pagamento, nota, desconto.
 * Nao mexem em material consumido, entao nao dependem do estado da producao.
 */
export async function editarPedido(
  _anterior: EstadoPedido,
  formData: FormData,
): Promise<EstadoPedido> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaEditar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  const pedido = await prisma.pedido.findUnique({
    where: { id: d.id },
    select: { itens: { select: { precoUnit: true, quantidade: true } } },
  });
  if (!pedido) return { erro: "Pedido nao encontrado." };

  // Desconto mudou, entao o total precisa ser recomposto a partir dos itens.
  const bruto = pedido.itens.reduce(
    (s, i) => s + paraNumero(i.precoUnit) * i.quantidade,
    0,
  );

  await prisma.pedido.update({
    where: { id: d.id },
    data: {
      canal: d.canal,
      prazoEntrega: d.prazoEntrega ? new Date(d.prazoEntrega) : null,
      formaPagamento: d.formaPagamento,
      pago: d.pago,
      desconto: d.desconto.toFixed(2),
      valorTotal: Math.max(0, bruto - d.desconto).toFixed(2),
      tipoNota: d.tipoNota === "" ? null : d.tipoNota,
      nfNumero: d.nfNumero || null,
      nfUrl: d.nfUrl || null,
      observacoes: d.observacoes || null,
    },
  });

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${d.id}`);
  revalidatePath("/");
  return { ok: "Pedido atualizado." };
}

/**
 * Troca os itens do pedido. So permitido enquanto a OP nao entrou na maquina:
 * depois de IMPRESSAO o material ja saiu do estoque.
 */
export async function editarItensPedido(
  _anterior: EstadoPedido,
  formData: FormData,
): Promise<EstadoPedido> {
  await exigirPapel("DONO", "MARKETING");

  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { erro: "Pedido invalido." };

  const desconto = z.coerce
    .number()
    .min(0)
    .safeParse(formData.get("desconto") ?? 0);
  if (!desconto.success) return { erro: "Desconto invalido." };

  const itens = lerItens(formData);
  if (!itens) return { erro: "Adicione ao menos um item valido." };

  const pedido = await prisma.pedido.findUnique({
    where: { id: id.data },
    select: {
      status: true,
      ordens: { select: { id: true, etapa: true } },
    },
  });
  if (!pedido) return { erro: "Pedido nao encontrado." };

  if (pedido.status === "CANCELADO") {
    return { erro: "Pedido cancelado nao pode ser editado." };
  }

  const travada = pedido.ordens.find(
    (o) => !ETAPAS_EDITAVEIS.includes(o.etapa),
  );
  if (travada) {
    return {
      erro: `A producao ja passou de "fila" (etapa ${travada.etapa}). Material foi consumido, entao os itens nao podem mais mudar. Cancele e refaca o pedido se precisar.`,
    };
  }

  const taxas = await carregarTaxas();
  if (!taxas) return { erro: "Configure as taxas de custo antes." };

  const resultado = await prepararItens(itens, taxas);
  if ("erro" in resultado) return { erro: resultado.erro };

  const valorTotal = Math.max(0, resultado.bruto - desconto.data);

  // Apagar e recriar em transacao: o conjunto de itens e substituido inteiro,
  // entao casar linha a linha so adicionaria complexidade sem ganho.
  await prisma.$transaction([
    prisma.itemPedido.deleteMany({ where: { pedidoId: id.data } }),
    prisma.pedido.update({
      where: { id: id.data },
      data: {
        desconto: desconto.data.toFixed(2),
        valorTotal: valorTotal.toFixed(2),
        custoTotal: resultado.custo.toFixed(2),
        itens: { create: resultado.itens },
      },
    }),
    prisma.ordemProducao.updateMany({
      where: { pedidoId: id.data },
      data: {
        etapa: resultado.todasAprovadas ? "ARTE_APROVADA" : "AGUARDANDO_ARTE",
      },
    }),
  ]);

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id.data}`);
  revalidatePath("/kanban");
  revalidatePath("/");
  return { ok: "Itens atualizados e custo recalculado." };
}

/**
 * Cancela o pedido.
 *
 * Nao existe exclusao de pedido, de proposito. O numero do pedido e o que voce
 * usa na conversa com o cliente; se o 12 sumir, o historico passa a ter um
 * buraco e ninguem sabe se foi cancelado ou se nunca existiu. Cancelado some
 * do kanban (a consulta filtra por status) e continua no relatorio de margem e
 * de canal.
 */
export async function cancelarPedido(formData: FormData) {
  await exigirPapel("DONO", "MARKETING");
  const id = z.uuid().parse(formData.get("id"));

  await prisma.pedido.update({
    where: { id },
    data: { status: "CANCELADO" },
  });

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
  revalidatePath("/kanban");
  revalidatePath("/");
}

/**
 * Desfaz o cancelamento. Existe porque cancelar virou um clique dentro do
 * kanban, e um clique errado sem volta e pior que dois cliques com volta.
 *
 * O status volta a refletir a etapa em que a OP parou, nao um valor fixo: se a
 * producao ja estava em Prensagem, o pedido volta para EM_PRODUCAO.
 */
export async function reabrirPedido(formData: FormData) {
  await exigirPapel("DONO", "MARKETING");
  const id = z.uuid().parse(formData.get("id"));

  const pedido = await prisma.pedido.findUniqueOrThrow({
    where: { id },
    select: { status: true, ordens: { select: { etapa: true } } },
  });

  if (pedido.status !== "CANCELADO") return;

  const etapa = pedido.ordens[0]?.etapa ?? "AGUARDANDO_ARTE";

  await prisma.pedido.update({
    where: { id },
    data: { status: statusDoPedidoPara(etapa) },
  });

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
  revalidatePath("/kanban");
  revalidatePath("/");
}
