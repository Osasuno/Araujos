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
      dica: "arte ainda não aprovada pelo cliente",
    },
    {
      etapa: "ARTE_APROVADA",
      rotulo: "Fila",
      dica: "pronto para entrar na máquina",
    },
    {
      etapa: "IMPRESSAO",
      rotulo: "Impressão",
      dica: "filme (DTF) ou papel (sublimação)",
    },
    { etapa: "PRENSAGEM", rotulo: "Prensagem", dica: "aplicação na peça" },
    { etapa: "CONFERENCIA", rotulo: "Conferência", dica: "qualidade e acabamento" },
    { etapa: "PRONTO", rotulo: "Pronto", dica: "embalado, aguardando saída" },
    { etapa: "ENTREGUE", rotulo: "Entregue", dica: "baixa concluída" },
  ];

/**
 * Proxima etapa na ordem do quadro, ou null se ja for a ultima.
 *
 * Existe para o card ter um botao de avancar: arrastar entre sete colunas com
 * rolagem horizontal numa tela de celular e justamente o que o estampador faz
 * o dia todo, e e onde o arraste funciona pior.
 */
export function proximaEtapa(atual: EtapaProducao): EtapaProducao | null {
  const i = COLUNAS.findIndex((c) => c.etapa === atual);
  return i >= 0 && i < COLUNAS.length - 1 ? COLUNAS[i + 1].etapa : null;
}

/** Numero so com digitos, no formato que o wa.me espera (55 + DDD + numero). */
export function linkWhatsApp(telefone: string | null): string | null {
  if (!telefone) return null;
  const digitos = telefone.replace(/\D/g, "");
  if (digitos.length < 10) return null;
  const comPais = digitos.startsWith("55") ? digitos : `55${digitos}`;
  return `https://wa.me/${comPais}`;
}

/** Link de rota no mapa, que e o que o entregador realmente usa. */
export function linkMapa(partes: (string | null | undefined)[]): string | null {
  const endereco = partes.filter(Boolean).join(", ").trim();
  if (endereco.length < 4) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(endereco)}`;
}

/** Colunas do quadro livre, usado para organizacao da equipe. */
export const COLUNAS_TAREFA: {
  coluna: ColunaTarefa;
  rotulo: string;
  dica: string;
}[] = [
  { coluna: "BACKLOG", rotulo: "Backlog", dica: "anotado, ainda não priorizado" },
  { coluna: "A_FAZER", rotulo: "A fazer", dica: "entra nesta semana" },
  { coluna: "FAZENDO", rotulo: "Fazendo", dica: "alguém está mexendo agora" },
  { coluna: "TRAVADA", rotulo: "Travada", dica: "esperando terceiro ou decisão" },
  { coluna: "FEITA", rotulo: "Feita", dica: "concluída" },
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
