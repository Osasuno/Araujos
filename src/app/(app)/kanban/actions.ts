"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EtapaProducao } from "@/generated/prisma/enums";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statusDoPedidoPara } from "@/lib/kanban";

const EsquemaMover = z.object({
  ordemId: z.uuid(),
  etapa: z.enum([
    "AGUARDANDO_ARTE",
    "ARTE_APROVADA",
    "IMPRESSAO",
    "PRENSAGEM",
    "CONFERENCIA",
    "PRONTO",
    "ENTREGUE",
  ]),
  posicao: z.number().int().min(0),
});

export async function moverCard(entrada: {
  ordemId: string;
  etapa: EtapaProducao;
  posicao: number;
}) {
  // Server Action e um endpoint POST publico: autorizar aqui, nao so no proxy.
  await exigirPapel("DONO", "ESTAMPADOR", "MARKETING");

  const dados = EsquemaMover.parse(entrada);
  const agora = new Date();

  const ordem = await prisma.ordemProducao.findUnique({
    where: { id: dados.ordemId },
    select: { iniciadaEm: true, pedidoId: true },
  });

  if (!ordem) throw new Error("Ordem de produção não encontrada.");

  const entrouNaMaquina = dados.etapa === "IMPRESSAO";
  const finalizou = dados.etapa === "ENTREGUE";

  // Card e pedido mudam juntos ou nao mudam: evita board e lista divergirem.
  await prisma.$transaction([
    prisma.ordemProducao.update({
      where: { id: dados.ordemId },
      data: {
        etapa: dados.etapa,
        posicaoKanban: dados.posicao,
        iniciadaEm:
          entrouNaMaquina && !ordem.iniciadaEm ? agora : ordem.iniciadaEm,
        concluidaEm: finalizou ? agora : null,
      },
    }),
    prisma.pedido.update({
      where: { id: ordem.pedidoId },
      data: { status: statusDoPedidoPara(dados.etapa) },
    }),
  ]);

  revalidatePath("/kanban");
  revalidatePath("/pedidos");
  revalidatePath("/");
}
