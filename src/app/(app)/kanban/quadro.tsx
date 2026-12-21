"use client";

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
import { COLUNAS } from "@/lib/kanban";
import { moverCard } from "./actions";

export type CardOP = {
  id: string;
  etapa: EtapaProducao;
  numero: number;
  cliente: string;
  pecas: number;
  tecnicas: Tecnica[];
  prazo: string | null;
  responsavel: string | null;
};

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

function Card({ card, arrastavel = true }: { card: CardOP; arrastavel?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: card.id,
    disabled: !arrastavel,
  });

  const dias = diasAte(card.prazo);
  const atrasado = dias !== null && dias < 0 && card.etapa !== "ENTREGUE";

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab touch-none rounded-lg bg-white p-3 text-left ring-1 active:cursor-grabbing ${
        atrasado ? "ring-red-300" : "ring-slate-200"
      } ${isDragging ? "opacity-30" : "hover:ring-marca-500"}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">#{card.numero}</span>
        <span className="text-xs text-slate-500">{card.pecas} pc</span>
      </div>
      <p className="mt-0.5 truncate text-sm text-slate-700">{card.cliente}</p>

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {card.tecnicas.map((t) => (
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
        {dias !== null ? (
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
        ) : null}
      </div>

      {card.responsavel ? (
        <p className="mt-2 truncate text-xs text-slate-500">
          {card.responsavel}
        </p>
      ) : null}
    </div>
  );
}

function Coluna({
  etapa,
  rotulo,
  dica,
  cards,
}: {
  etapa: EtapaProducao;
  rotulo: string;
  dica: string;
  cards: CardOP[];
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
          <Card key={c.id} card={c} />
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
  const [erro, setErro] = useState<string | null>(null);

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

  return (
    <>
      {erro ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      ) : null}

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
              cards={otimista.filter((c) => c.etapa === col.etapa)}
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
    </>
  );
}
