import type {
  ColunaTarefa,
  EtapaProducao,
  Prioridade,
  StatusPedido,
} from "@/generated/prisma/enums";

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

/** Colunas do quadro livre, usado para organizacao da equipe. */
export const COLUNAS_TAREFA: {
  coluna: ColunaTarefa;
  rotulo: string;
  dica: string;
}[] = [
  { coluna: "BACKLOG", rotulo: "Backlog", dica: "anotado, ainda nao priorizado" },
  { coluna: "A_FAZER", rotulo: "A fazer", dica: "entra nesta semana" },
  { coluna: "FAZENDO", rotulo: "Fazendo", dica: "alguem esta tocando agora" },
  { coluna: "TRAVADA", rotulo: "Travada", dica: "esperando terceiro ou decisao" },
  { coluna: "FEITA", rotulo: "Feita", dica: "concluida" },
];

export const ROTULO_PRIORIDADE: Record<Prioridade, string> = {
  BAIXA: "Baixa",
  MEDIA: "Media",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export const TOM_PRIORIDADE: Record<Prioridade, string> = {
  BAIXA: "bg-slate-100 text-slate-600",
  MEDIA: "bg-sky-50 text-sky-700",
  ALTA: "bg-amber-50 text-amber-700",
  URGENTE: "bg-red-50 text-red-700",
};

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
