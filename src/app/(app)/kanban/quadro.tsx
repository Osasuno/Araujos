"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import type { EtapaProducao, Tecnica } from "@/generated/prisma/enums";
import { COLUNAS, linkWhatsApp, proximaEtapa } from "@/lib/kanban";
import { MiniaturaArte } from "@/components/miniatura-arte";
import { moverCard } from "./actions";
import { cancelarPedido } from "../pedidos/actions";

export type ItemCard = {
  id: string;
  arteNome: string;
  arteStatus: string;
  arteUrl: string | null;
  arteVisualizavel: boolean;
  arteExtensao: string;
  produto: string;
  tecnica: Tecnica;
  posicao: string;
  quantidade: number;
  medida: string;
};

export type CardOP = {
  id: string;
  etapa: EtapaProducao;
  pedidoId: string;
  numero: number;
  cliente: string;
  telefone: string | null;
  prazo: string | null;
  responsavel: string | null;
  observacoes: string | null;
  pecas: number;
  itens: ItemCard[];
};

const ROTULO_POSICAO: Record<string, string> = {
  FRENTE: "Frente",
  COSTAS: "Costas",
  FRENTE_E_COSTAS: "Frente e costas",
  MANGA: "Manga",
  BOLSO: "Bolso",
  BARRA: "Barra",
  PERSONALIZADA: "Outra",
};

function rotuloTecnica(t: Tecnica) {
  return t === "DTF" ? "DTF" : "Sublimacao";
}

function diasAte(iso: string | null): number | null {
  if (!iso) return null;
  const alvo = new Date(iso);
  alvo.setHours(0, 0, 0, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
}

function Etiqueta({ children, tom }: { children: string; tom: string }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${tom}`}>
      {children}
    </span>
  );
}

function EtiquetaPrazo({ card }: { card: CardOP }) {
  const dias = diasAte(card.prazo);
  if (dias === null) return null;
  const atrasado = dias < 0 && card.etapa !== "ENTREGUE";

  return (
    <Etiqueta
      tom={
        atrasado
          ? "bg-red-50 text-red-700"
          : dias <= 2
            ? "bg-amber-50 text-amber-700"
            : "bg-slate-100 text-slate-600"
      }
    >
      {atrasado
        ? `${Math.abs(dias)}d atrasado`
        : dias === 0
          ? "hoje"
          : `${dias}d`}
    </Etiqueta>
  );
}

function Card({
  card,
  arrastavel = true,
  aoExpandir,
  aoAvancar,
}: {
  card: CardOP;
  arrastavel?: boolean;
  aoExpandir?: () => void;
  aoAvancar?: () => void;
}) {
  const proxima = proximaEtapa(card.etapa);
  const rotuloProxima = proxima
    ? COLUNAS.find((c) => c.etapa === proxima)?.rotulo
    : null;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: card.id,
    disabled: !arrastavel,
  });

  const dias = diasAte(card.prazo);
  const atrasado = dias !== null && dias < 0 && card.etapa !== "ENTREGUE";
  const principal = card.itens[0];
  const restantes = card.itens.length - 1;
  const arteParada = card.itens.some((i) => i.arteStatus !== "APROVADA");

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab touch-none rounded-lg bg-white p-2.5 text-left ring-1 active:cursor-grabbing ${
        atrasado ? "ring-red-300" : "ring-slate-200"
      } ${isDragging ? "opacity-30" : "hover:ring-marca-500"}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">#{card.numero}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">{card.pecas} pc</span>
          {aoExpandir ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={aoExpandir}
              aria-label={`Ver detalhes do pedido ${card.numero}`}
              className="rounded px-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              expandir
            </button>
          ) : null}
          {/*
            Um toque em vez de um arraste. Arrastar entre sete colunas com
            rolagem horizontal e ruim no celular, que e onde o estampador usa.
          */}
          {aoAvancar && proxima ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={aoAvancar}
              title={`Avançar para ${rotuloProxima}`}
              aria-label={`Avançar pedido ${card.numero} para ${rotuloProxima}`}
              className="rounded bg-marca-50 px-1.5 text-sm leading-5 font-semibold text-marca-700 hover:bg-marca-100"
            >
              →
            </button>
          ) : null}
        </div>
      </div>

      <p className="truncate text-sm text-slate-700">{card.cliente}</p>

      {principal ? (
        <div className="mt-2 flex gap-2">
          <MiniaturaArte
            url={principal.arteUrl}
            visualizavel={principal.arteVisualizavel}
            extensao={principal.arteExtensao}
            nome={principal.arteNome}
            className="h-11 w-11"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-slate-800">
              {principal.arteNome}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {principal.produto}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {rotuloTecnica(principal.tecnica)} ·{" "}
              {ROTULO_POSICAO[principal.posicao] ?? principal.posicao} ·{" "}
              {principal.medida}
            </p>
          </div>
        </div>
      ) : null}

      {restantes > 0 ? (
        <p className="mt-1.5 text-[11px] text-slate-400">
          + {restantes} outro{restantes > 1 ? "s" : ""} item
          {restantes > 1 ? "s" : ""}
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {[...new Set(card.itens.map((i) => i.tecnica))].map((t) => (
          <Etiqueta
            key={t}
            tom={
              t === "DTF"
                ? "bg-marca-50 text-marca-700"
                : "bg-teal-50 text-teal-700"
            }
          >
            {t === "DTF" ? "DTF" : "Subl."}
          </Etiqueta>
        ))}
        <EtiquetaPrazo card={card} />
        {arteParada ? (
          <Etiqueta tom="bg-amber-50 text-amber-700">arte pendente</Etiqueta>
        ) : null}
      </div>

      {card.responsavel ? (
        <p className="mt-1.5 truncate text-xs text-slate-500">
          {card.responsavel}
        </p>
      ) : null}
    </div>
  );
}

function PainelDetalhe({
  card,
  aoFechar,
}: {
  card: CardOP;
  aoFechar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Pedido ${card.numero}`}
      onClick={aoFechar}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Pedido #{card.numero}</h2>
            <p className="text-sm text-slate-600">
              {card.cliente}
              {card.telefone ? (
                <>
                  {" · "}
                  <a
                    href={`tel:${card.telefone}`}
                    className="text-marca-700 underline"
                  >
                    {card.telefone}
                  </a>
                  {linkWhatsApp(card.telefone) ? (
                    <>
                      {" · "}
                      <a
                        href={linkWhatsApp(card.telefone)!}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-emerald-700 underline"
                      >
                        WhatsApp
                      </a>
                    </>
                  ) : null}
                </>
              ) : null}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <Etiqueta tom="bg-slate-100 text-slate-600">
                {COLUNAS.find((c) => c.etapa === card.etapa)?.rotulo ??
                  card.etapa}
              </Etiqueta>
              <EtiquetaPrazo card={card} />
              <Etiqueta tom="bg-slate-100 text-slate-600">
                {`${card.pecas} peca${card.pecas > 1 ? "s" : ""}`}
              </Etiqueta>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100"
          >
            fechar
          </button>
        </div>

        {card.observacoes ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {card.observacoes}
          </p>
        ) : null}

        <ul className="mt-4 space-y-3">
          {card.itens.map((item, i) => (
            <li
              key={item.id}
              className="flex gap-3 rounded-xl bg-slate-50 p-3"
            >
              <MiniaturaArte
                url={item.arteUrl}
                visualizavel={item.arteVisualizavel}
                extensao={item.arteExtensao}
                nome={item.arteNome}
                className="h-24 w-24"
              />
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">
                    {item.quantidade}x {item.arteNome}
                  </span>
                  {item.arteStatus !== "APROVADA" ? (
                    <Etiqueta tom="bg-amber-100 text-amber-800">
                      arte não aprovada
                    </Etiqueta>
                  ) : null}
                </div>
                <p className="mt-0.5 text-slate-700">{item.produto}</p>
                <p className="mt-0.5 text-slate-500">
                  {rotuloTecnica(item.tecnica)} ·{" "}
                  {ROTULO_POSICAO[item.posicao] ?? item.posicao} ·{" "}
                  {item.medida}
                </p>
                {item.arteUrl ? (
                  <a
                    href={item.arteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-xs text-marca-700 underline"
                  >
                    abrir arquivo da arte
                  </a>
                ) : null}
              </div>
              <span className="text-xs text-slate-400">#{i + 1}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
          <Link
            href={`/pedidos/${card.pedidoId}`}
            className="rounded-lg bg-marca-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-marca-700"
          >
            Abrir pedido completo
          </Link>

          {/*
            Confirmacao em dois passos em vez de window.confirm: cancelar fica a
            um clique de distancia dentro de um quadro que se arrasta, entao o
            toque errado nao pode valer.
          */}
          {confirmando ? (
            <form action={cancelarPedido} className="flex items-center gap-2">
              <input type="hidden" name="id" value={card.pedidoId} />
              <span className="text-sm text-red-700">Cancelar mesmo?</span>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                Sim, cancelar
              </button>
              <button
                type="button"
                onClick={() => setConfirmando(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Não
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              className="rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
            >
              Cancelar pedido
            </button>
          )}
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Cancelar tira o card do quadro e mantem o pedido no histórico. Da para
          reabrir na tela do pedido.
        </p>
      </div>
    </div>
  );
}

function Coluna({
  etapa,
  rotulo,
  dica,
  cards,
  aoExpandir,
  aoAvancar,
}: {
  etapa: EtapaProducao;
  rotulo: string;
  dica: string;
  cards: CardOP[];
  aoExpandir: (card: CardOP) => void;
  aoAvancar: (card: CardOP) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa });

  return (
    <div className="flex w-64 shrink-0 flex-col">
      <div className="px-1 pb-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">{rotulo}</h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {cards.length}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{dica}</p>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-32 flex-1 flex-col gap-2 rounded-xl p-2 transition ${
          isOver ? "bg-marca-50 ring-2 ring-marca-500" : "bg-slate-100"
        }`}
      >
        {cards.map((c) => (
          <Card
            key={c.id}
            card={c}
            aoExpandir={() => aoExpandir(c)}
            aoAvancar={() => aoAvancar(c)}
          />
        ))}
        {cards.length === 0 ? (
          <p className="px-1 py-4 text-center text-xs text-slate-400">vazio</p>
        ) : null}
      </div>
    </div>
  );
}

export function Quadro({ cards }: { cards: CardOP[] }) {
  const [, iniciarTransicao] = useTransition();
  const [arrastando, setArrastando] = useState<CardOP | null>(null);
  const [detalhe, setDetalhe] = useState<CardOP | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState("");

  const [otimista, aplicarOtimista] = useOptimistic(
    cards,
    (estado: CardOP[], mov: { id: string; etapa: EtapaProducao }) =>
      estado.map((c) => (c.id === mov.id ? { ...c, etapa: mov.etapa } : c)),
  );

  // Mouse exige 6px de movimento e o toque 200ms: sem isso um clique simples
  // no celular ja comeca a arrastar o card.
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
  );

  function mover(card: CardOP, etapaDestino: EtapaProducao) {
    const posicao = otimista.filter((c) => c.etapa === etapaDestino).length;
    iniciarTransicao(async () => {
      aplicarOtimista({ id: card.id, etapa: etapaDestino });
      setErro(null);
      try {
        await moverCard({ ordemId: card.id, etapa: etapaDestino, posicao });
      } catch {
        // o revalidate nao veio: o estado otimista reverte sozinho
        setErro("Não foi possível mover o card. Tente de novo.");
      }
    });
  }

  function avancar(card: CardOP) {
    const proxima = proximaEtapa(card.etapa);
    if (proxima) mover(card, proxima);
  }

  function aoIniciar(evento: DragStartEvent) {
    setArrastando(otimista.find((c) => c.id === evento.active.id) ?? null);
  }

  function aoSoltar(evento: DragEndEvent) {
    setArrastando(null);
    const { active, over } = evento;
    if (!over) return;

    const etapaDestino = over.id as EtapaProducao;
    const card = otimista.find((c) => c.id === active.id);
    if (!card || card.etapa === etapaDestino) return;

    const posicao = otimista.filter((c) => c.etapa === etapaDestino).length;

    iniciarTransicao(async () => {
      aplicarOtimista({ id: card.id, etapa: etapaDestino });
      setErro(null);
      try {
        await moverCard({ ordemId: card.id, etapa: etapaDestino, posicao });
      } catch {
        // o revalidate nao veio: o estado otimista reverte sozinho
        setErro("Nao foi possivel mover o card. Tente de novo.");
      }
    });
  }

  // Filtro em memoria, nao na URL: os cards ja vieram todos e o quadro precisa
  // continuar arrastavel enquanto filtra. Ir ao servidor a cada tecla
  // recarregaria o DndContext no meio do arraste.
  const termo = filtro.trim().toLowerCase();
  const visiveis = termo
    ? otimista.filter((c) =>
        [
          String(c.numero),
          c.cliente,
          c.responsavel ?? "",
          ...c.itens.flatMap((i) => [i.arteNome, i.produto]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(termo),
      )
    : otimista;

  const escondidos = otimista.length - visiveis.length;

  return (
    <>
      {erro ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {erro}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pb-3">
        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="filtro-producao" className="sr-only">
            Filtrar cards da produção
          </label>
          <input
            id="filtro-producao"
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Número, cliente, arte ou peça"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
          />
        </div>
        {escondidos > 0 ? (
          <span className="text-xs text-slate-500">
            {escondidos} card(s) fora do filtro
          </span>
        ) : null}
      </div>

      <DndContext
        sensors={sensores}
        collisionDetection={closestCorners}
        onDragStart={aoIniciar}
        onDragEnd={aoSoltar}
      >
        <div className="rolagem-suave flex gap-3 overflow-x-auto pb-4">
          {COLUNAS.map((col) => (
            <Coluna
              key={col.etapa}
              etapa={col.etapa}
              rotulo={col.rotulo}
              dica={col.dica}
              cards={visiveis.filter((c) => c.etapa === col.etapa)}
              aoExpandir={setDetalhe}
              aoAvancar={avancar}
            />
          ))}
        </div>

        <DragOverlay>
          {arrastando ? (
            <div className="w-60 rotate-2">
              <Card card={arrastando} arrastavel={false} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {detalhe ? (
        <PainelDetalhe card={detalhe} aoFechar={() => setDetalhe(null)} />
      ) : null}
    </>
  );
}
