"use client";

import { useActionState, useMemo, useOptimistic, useState, useTransition } from "react";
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
import type { ColunaTarefa, Prioridade } from "@/generated/prisma/enums";
import { COLUNAS_TAREFA, TOM_PRIORIDADE } from "@/lib/kanban";
import { Alerta, Botao, Campo, Selecao } from "@/components/ui";
import {
  criarTarefa,
  editarTarefa,
  excluirTarefa,
  moverTarefa,
  type EstadoTarefa,
} from "./acoes-tarefa";

export type CardTarefa = {
  id: string;
  titulo: string;
  descricao: string | null;
  coluna: ColunaTarefa;
  prioridade: Prioridade;
  prazo: string | null;
  responsavelId: string | null;
  responsavel: string | null;
};

type Pessoa = { id: string; nome: string };

const PRIORIDADES = [
  { valor: "BAIXA", rotulo: "Baixa" },
  { valor: "MEDIA", rotulo: "Media" },
  { valor: "ALTA", rotulo: "Alta" },
  { valor: "URGENTE", rotulo: "Urgente" },
];

function diasAte(iso: string | null): number | null {
  if (!iso) return null;
  const alvo = new Date(iso);
  alvo.setHours(0, 0, 0, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
}

function paraInputDate(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
}

function Card({
  card,
  arrastavel = true,
  aoAbrir,
}: {
  card: CardTarefa;
  arrastavel?: boolean;
  aoAbrir?: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `t-${card.id}`,
    disabled: !arrastavel,
  });

  const dias = diasAte(card.prazo);
  const atrasado = dias !== null && dias < 0 && card.coluna !== "FEITA";

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab touch-none rounded-lg bg-white p-2.5 ring-1 active:cursor-grabbing ${
        atrasado ? "ring-red-300" : "ring-slate-200"
      } ${isDragging ? "opacity-30" : "hover:ring-marca-500"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`text-sm leading-snug font-medium ${
            card.coluna === "FEITA" ? "text-slate-400 line-through" : ""
          }`}
        >
          {card.titulo}
        </p>
        {aoAbrir ? (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={aoAbrir}
            aria-label={`Editar ${card.titulo}`}
            className="shrink-0 rounded px-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            editar
          </button>
        ) : null}
      </div>

      {card.descricao ? (
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
          {card.descricao}
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-1">
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${TOM_PRIORIDADE[card.prioridade]}`}
        >
          {card.prioridade[0] + card.prioridade.slice(1).toLowerCase()}
        </span>
        {dias !== null ? (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              atrasado
                ? "bg-red-50 text-red-700"
                : dias <= 2
                  ? "bg-amber-50 text-amber-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {atrasado
              ? `${Math.abs(dias)}d atrasado`
              : dias === 0
                ? "hoje"
                : `${dias}d`}
          </span>
        ) : null}
        {card.responsavel ? (
          <span className="truncate text-[10px] text-slate-500">
            {card.responsavel.split(" ")[0]}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Coluna({
  coluna,
  rotulo,
  dica,
  cards,
  aoAbrir,
}: {
  coluna: ColunaTarefa;
  rotulo: string;
  dica: string;
  cards: CardTarefa[];
  aoAbrir: (card: CardTarefa) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `tc-${coluna}` });

  return (
    <div className="flex w-60 shrink-0 flex-col">
      <div className="px-1 pb-2">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">{rotulo}</h3>
          <span className="text-xs text-slate-400 tabular-nums">
            {cards.length}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{dica}</p>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-28 flex-1 flex-col gap-2 rounded-xl p-2 transition ${
          isOver ? "bg-marca-50 ring-2 ring-marca-500" : "bg-slate-100"
        }`}
      >
        {cards.map((c) => (
          <Card key={c.id} card={c} aoAbrir={() => aoAbrir(c)} />
        ))}
        {cards.length === 0 ? (
          <p className="px-1 py-3 text-center text-xs text-slate-400">vazio</p>
        ) : null}
      </div>
    </div>
  );
}

function FormularioCard({
  card,
  pessoas,
  aoFechar,
}: {
  card: CardTarefa | null;
  pessoas: Pessoa[];
  aoFechar: () => void;
}) {
  const [estado, acao, pendente] = useActionState<EstadoTarefa, FormData>(
    card ? editarTarefa : criarTarefa,
    {},
  );

  const opcoesPessoa = [
    { valor: "", rotulo: "Sem responsável" },
    ...pessoas.map((p) => ({ valor: p.id, rotulo: p.nome })),
  ];

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          {card ? "Editar card" : "Novo card"}
        </h3>
        <button
          type="button"
          onClick={aoFechar}
          className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
        >
          fechar
        </button>
      </div>

      <form action={acao} className="space-y-3">
        {card ? <input type="hidden" name="id" value={card.id} /> : null}

        <Campo
          rotulo="Titulo"
          nome="titulo"
          required
          maxLength={160}
          defaultValue={card?.titulo ?? ""}
        />
        <Campo
          rotulo="Descrição"
          nome="descricao"
          maxLength={1000}
          defaultValue={card?.descricao ?? ""}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Selecao
            rotulo="Prioridade"
            nome="prioridade"
            opcoes={PRIORIDADES}
            defaultValue={card?.prioridade ?? "MEDIA"}
          />
          <Selecao
            rotulo="Responsável"
            nome="responsavelId"
            opcoes={opcoesPessoa}
            defaultValue={card?.responsavelId ?? ""}
          />
          <Campo
            rotulo="Prazo"
            nome="prazo"
            type="date"
            defaultValue={paraInputDate(card?.prazo ?? null)}
          />
        </div>

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <div className="flex items-center gap-2">
          <Botao type="submit" disabled={pendente}>
            {pendente ? "Salvando..." : card ? "Salvar" : "Adicionar ao backlog"}
          </Botao>

          {card ? (
            <button
              type="submit"
              formAction={excluirTarefa}
              formNoValidate
              className="rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
            >
              Excluir
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

export function QuadroTarefas({
  cards,
  pessoas,
  usuarioId,
}: {
  cards: CardTarefa[];
  pessoas: Pessoa[];
  usuarioId: string;
}) {
  const [, iniciarTransicao] = useTransition();
  const [arrastando, setArrastando] = useState<CardTarefa | null>(null);
  const [editando, setEditando] = useState<CardTarefa | null>(null);
  const [criando, setCriando] = useState(false);
  const [soMeus, setSoMeus] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [otimista, aplicarOtimista] = useOptimistic(
    cards,
    (estado: CardTarefa[], mov: { id: string; coluna: ColunaTarefa }) =>
      estado.map((c) => (c.id === mov.id ? { ...c, coluna: mov.coluna } : c)),
  );

  const visiveis = useMemo(
    () => (soMeus ? otimista.filter((c) => c.responsavelId === usuarioId) : otimista),
    [otimista, soMeus, usuarioId],
  );

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  function aoIniciar(evento: DragStartEvent) {
    const id = String(evento.active.id).replace(/^t-/, "");
    setArrastando(otimista.find((c) => c.id === id) ?? null);
  }

  function aoSoltar(evento: DragEndEvent) {
    setArrastando(null);
    const { active, over } = evento;
    if (!over) return;

    const coluna = String(over.id).replace(/^tc-/, "") as ColunaTarefa;
    const id = String(active.id).replace(/^t-/, "");
    const card = otimista.find((c) => c.id === id);
    if (!card || card.coluna === coluna) return;

    const posicao = otimista.filter((c) => c.coluna === coluna).length;

    iniciarTransicao(async () => {
      aplicarOtimista({ id, coluna });
      setErro(null);
      try {
        await moverTarefa({ id, coluna, posicao });
      } catch {
        setErro("Nao foi possivel mover o card. Tente de novo.");
      }
    });
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Quadro da equipe</h2>
          <p className="text-sm text-slate-500">
            Seus cards. Não tem ligacao com pedido: serve para ideia, compra,
            conserto, combinado com fornecedor.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={soMeus}
              onChange={(e) => setSoMeus(e.target.checked)}
            />
            Só meus
          </label>
          <Botao
            type="button"
            onClick={() => {
              setEditando(null);
              setCriando((v) => !v);
            }}
          >
            {criando ? "Cancelar" : "+ Novo card"}
          </Botao>
        </div>
      </div>

      {erro ? <Alerta>{erro}</Alerta> : null}

      {criando ? (
        <FormularioCard
          card={null}
          pessoas={pessoas}
          aoFechar={() => setCriando(false)}
        />
      ) : null}

      {editando ? (
        <FormularioCard
          key={editando.id}
          card={editando}
          pessoas={pessoas}
          aoFechar={() => setEditando(null)}
        />
      ) : null}

      <DndContext
        sensors={sensores}
        collisionDetection={closestCorners}
        onDragStart={aoIniciar}
        onDragEnd={aoSoltar}
      >
        <div className="rolagem-suave flex gap-3 overflow-x-auto pb-4">
          {COLUNAS_TAREFA.map((col) => (
            <Coluna
              key={col.coluna}
              coluna={col.coluna}
              rotulo={col.rotulo}
              dica={col.dica}
              cards={visiveis.filter((c) => c.coluna === col.coluna)}
              aoAbrir={(card) => {
                setCriando(false);
                setEditando(card);
              }}
            />
          ))}
        </div>

        <DragOverlay>
          {arrastando ? (
            <div className="w-56 rotate-2">
              <Card card={arrastando} arrastavel={false} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
