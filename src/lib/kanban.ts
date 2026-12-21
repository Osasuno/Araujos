import type { EtapaProducao, StatusPedido } from "@/generated/prisma/enums";

export const COLUNAS: { etapa: EtapaProducao; rotulo: string; dica: string }[] =
  [
    {
      etapa: "AGUARDANDO_ARTE",
      rotulo: "Aguardando arte",
      dica: "arte ainda nao aprovada pelo cliente",
    },
    {
      etapa: "ARTE_APROVADA",
      rotulo: "Fila",
      dica: "pronto para entrar na maquina",
    },
    {
      etapa: "IMPRESSAO",
      rotulo: "Impressao",
      dica: "filme (DTF) ou papel (sublimacao)",
    },
    { etapa: "PRENSAGEM", rotulo: "Prensagem", dica: "aplicacao na peca" },
    { etapa: "CONFERENCIA", rotulo: "Conferencia", dica: "qualidade e acabamento" },
    { etapa: "PRONTO", rotulo: "Pronto", dica: "embalado, aguardando saida" },
    { etapa: "ENTREGUE", rotulo: "Entregue", dica: "baixa concluida" },
  ];

/**
 * O kanban e a fonte de verdade do andamento: mover o card reposiciona o
 * status do pedido. Sem isso o board vira enfeite e a lista de pedidos mente.
 */
export function statusDoPedidoPara(etapa: EtapaProducao): StatusPedido {
  switch (etapa) {
    case "AGUARDANDO_ARTE":
    case "ARTE_APROVADA":
      return "CONFIRMADO";
    case "IMPRESSAO":
    case "PRENSAGEM":
    case "CONFERENCIA":
      return "EM_PRODUCAO";
    case "PRONTO":
      return "PRONTO";
    case "ENTREGUE":
      return "ENTREGUE";
  }
}
